import { Solar } from 'lunar-javascript';
import { elements, type BaziResult, type ElementName } from '../types';
import { profileFromCounts } from './scoring';

const elementMap: Record<string, ElementName> = {
  甲: '木', 乙: '木', 寅: '木', 卯: '木', 丙: '火', 丁: '火', 巳: '火', 午: '火',
  戊: '土', 己: '土', 辰: '土', 戌: '土', 丑: '土', 未: '土', 庚: '金', 辛: '金', 申: '金', 酉: '金',
  壬: '水', 癸: '水', 亥: '水', 子: '水',
};
const yang = new Set(['甲', '丙', '戊', '庚', '壬', '子', '寅', '辰', '午', '申', '戌']);

export function calculateBazi(date: string, time: string): BaziResult {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  if (![year, month, day, hour, minute].every(Number.isFinite)) throw new Error('出生日期或时间不完整');
  const eightChar = Solar.fromYmdHms(year, month, day, hour, minute, 0).getLunar().getEightChar();
  const pillars = { year: eightChar.getYear(), month: eightChar.getMonth(), day: eightChar.getDay(), hour: eightChar.getTime() };
  const chars = Object.values(pillars).join('').split('');
  if (chars.length !== 8 || chars.some((char) => !elementMap[char])) throw new Error('未能得到有效四柱');
  const counts = Object.fromEntries(elements.map((item) => [item, 0])) as Record<ElementName, number>;
  let yangCount = 0;
  chars.forEach((char) => { counts[elementMap[char]] += 1; if (yang.has(char)) yangCount += 1; });
  return { ...profileFromCounts(counts), pillars, yinYang: { yin: 8 - yangCount, yang: yangCount } };
}
