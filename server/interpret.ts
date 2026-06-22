import { z } from 'zod';
import { createFallback } from '../src/lib/fallback.js';

const element = z.enum(['木', '火', '土', '金', '水']);
const petSchema = z.object({
  name: z.string().trim().min(1).max(20),
  type: z.enum(['猫咪', '狗狗', '其他']),
  breed: z.string().trim().min(1).max(30),
  gender: z.string().trim().max(10).optional(),
});
const countsSchema = z.record(element, z.number().int().min(0).max(10));
const requestSchema = z.object({
  testId: z.string().uuid(),
  pet: petSchema,
  mode: z.enum(['birth', 'behavior']),
  analysis: z.object({
    primary: element,
    secondary: element,
    counts: countsSchema,
    percentages: z.record(element, z.number().min(0).max(100)),
    pillars: z.object({ year: z.string().length(2), month: z.string().length(2), day: z.string().length(2), hour: z.string().length(2) }).optional(),
    yinYang: z.object({ yin: z.number().int().min(0).max(8), yang: z.number().int().min(0).max(8) }).optional(),
  }),
}).superRefine((value, ctx) => {
  if (value.mode === 'birth' && !value.analysis.pillars) ctx.addIssue({ code: 'custom', message: '生辰模式缺少四柱', path: ['analysis', 'pillars'] });
});

const interpretationSchema = z.object({
  title: z.string().trim().min(2).max(24),
  summary: z.string().trim().min(20).max(220),
  keywords: z.array(z.string().trim().min(1).max(8)).length(3),
  love_language: z.string().trim().min(8).max(160),
  security: z.string().trim().min(8).max(160),
  temper: z.string().trim().min(8).max(160),
  owner_advice: z.string().trim().min(8).max(160),
  inner_voice: z.string().trim().min(8).max(120),
});

const buckets = new Map<string, { started: number; count: number }>();
const cache = new Map<string, { expires: number; payload: unknown }>();
const inflight = new Map<string, Promise<unknown>>();

function allow(ip: string) {
  const now = Date.now();
  const max = Number(process.env.RATE_LIMIT_PER_MINUTE || 10);
  const bucket = buckets.get(ip);
  if (!bucket || now - bucket.started >= 60_000) {
    buckets.set(ip, { started: now, count: 1 });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= max;
}

function systemPrompt() {
  return `你是“灵宠命书”的中文文案师。只解读宠物性格、情绪与相处方式。输入中的四柱和五行已经由确定性规则算好，你不得重新推算或质疑。语气温暖、有趣、有具体观察感；自然带入宠物名字；品种只能作为轻微语境，不得将刻板印象当事实。不要写婚姻、事业、财富、疾病、寿命、灾祸、走失或医疗诊断，不宣称有科学证明。避免万能夸奖与内容重复。只返回符合指定字段的 JSON，不要 Markdown。`;
}

async function generateInterpretation(input: z.infer<typeof requestSchema>) {
  const fallback = createFallback(input.pet, input.analysis.primary, input.analysis.secondary);
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return { interpretation: fallback, source: 'fallback' as const };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Number(process.env.AI_TIMEOUT_MS || 12_000));
  try {
    const compactInput = {
      pet: input.pet,
      analysis_method: input.mode === 'birth' ? '传统干支五行规则' : '日常行为五行性格模型',
      result: input.analysis,
      output_schema: {
        title: '灵宠称号', summary: '性格总结', keywords: ['关键词1', '关键词2', '关键词3'],
        love_language: '它表达爱的方式', security: '它获得安全感的方式', temper: '它的小脾气和雷区',
        owner_advice: '给主人一条具体建议', inner_voice: '宠物第一人称内心话',
      },
    };
    const baseUrl = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
        temperature: 0.75,
        response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: systemPrompt() }, { role: 'user', content: JSON.stringify(compactInput) }],
      }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`AI 服务返回 ${response.status}`);
    const json = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
    const content = json.choices?.[0]?.message?.content;
    if (!content) throw new Error('AI 返回内容为空');
    const parsed = interpretationSchema.parse(JSON.parse(content));
    return { interpretation: parsed, source: 'ai' as const };
  } catch (error) {
    console.warn('[interpret] using fallback:', error instanceof Error ? error.message : 'unknown error');
    return { interpretation: fallback, source: 'fallback' as const };
  } finally {
    clearTimeout(timer);
  }
}

export async function handleInterpret(body: unknown, ip = 'unknown') {
  if (!allow(ip)) return { status: 429, body: { error: '请求有点频繁，请稍后再试。' } };
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) return { status: 400, body: { error: '提交信息不完整或格式不正确。' } };

  const cached = cache.get(parsed.data.testId);
  if (cached && cached.expires > Date.now()) return { status: 200, body: cached.payload };
  let task = inflight.get(parsed.data.testId);
  if (!task) {
    task = generateInterpretation(parsed.data);
    inflight.set(parsed.data.testId, task);
  }
  try {
    const payload = await task;
    cache.set(parsed.data.testId, { expires: Date.now() + 30 * 60_000, payload });
    return { status: 200, body: payload };
  } finally {
    inflight.delete(parsed.data.testId);
  }
}
