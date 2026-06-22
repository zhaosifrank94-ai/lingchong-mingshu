import { useMemo, useRef, useState } from 'react';
import { breeds } from './data/breeds';
import { behaviorQuestions } from './data/behaviorQuestions';
import { createFallback } from './lib/fallback';
import { profileFromCounts } from './lib/scoring';
import { downloadBlob, renderShareImage } from './lib/shareImage';
import { elements, type AnalysisMode, type BaziResult, type ElementName, type FinalResult, type Interpretation, type PetInfo, type PetType } from './types';

type Screen = 'basic' | 'birth' | 'quiz' | 'loading' | 'result';
const emptyCounts = () => Object.fromEntries(elements.map((item) => [item, 0])) as Record<ElementName, number>;
const isWechat = () => /MicroMessenger/i.test(navigator.userAgent);
const prefersImagePreview = () => /MicroMessenger|iPhone|iPad|iPod/i.test(navigator.userAgent);

function createTestId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = new Uint8Array(16); crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40; bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((value) => value.toString(16).padStart(2, '0'));
  return `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-${hex.slice(6, 8).join('')}-${hex.slice(8, 10).join('')}-${hex.slice(10).join('')}`;
}

async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    const field = document.createElement('textarea'); field.value = text; field.setAttribute('readonly', ''); field.style.position = 'fixed'; field.style.opacity = '0';
    document.body.appendChild(field); field.select(); const copied = document.execCommand('copy'); field.remove(); return copied;
  }
}

function Brand() {
  return <header className="brand"><span className="brand-mark">灵</span><div><strong>灵宠命书</strong><small>读懂它的小脾气，也读懂它的爱</small></div></header>;
}

function StepHeader({ eyebrow, title, note }: { eyebrow: string; title: string; note?: string }) {
  return <div className="step-heading"><p className="eyebrow">{eyebrow}</p><h1>{title}</h1>{note && <p className="subtitle">{note}</p>}</div>;
}

function App() {
  const [screen, setScreen] = useState<Screen>('basic');
  const [petDraft, setPetDraft] = useState({ name: '', type: '猫咪' as PetType, breedChoice: '', customBreed: '', gender: '' });
  const [pet, setPet] = useState<PetInfo | null>(null);
  const [birth, setBirth] = useState({ date: '', time: '', city: '', timezone: 'UTC+8' });
  const [quizIndex, setQuizIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, ElementName>>({});
  const [result, setResult] = useState<FinalResult | null>(null);
  const [error, setError] = useState('');
  const [shareBusy, setShareBusy] = useState(false);
  const [shareNotice, setShareNotice] = useState('');
  const [wechatGuide, setWechatGuide] = useState(false);
  const [savePreviewUrl, setSavePreviewUrl] = useState('');
  const requestLock = useRef(false);

  const actualBreed = petDraft.breedChoice === '其他' ? petDraft.customBreed.trim() : petDraft.breedChoice;
  const basicValid = petDraft.name.trim().length > 0 && petDraft.name.trim().length <= 20 && actualBreed.length > 0 && actualBreed.length <= 30;
  const maxDate = useMemo(() => new Date().toLocaleDateString('en-CA'), []);

  function commitPet(): PetInfo | null {
    if (!basicValid) { setError('请先填写宠物名字和品种。'); return null; }
    const value: PetInfo = { name: petDraft.name.trim(), type: petDraft.type, breed: actualBreed, gender: petDraft.gender || undefined };
    setPet(value); setError(''); return value;
  }

  function chooseMode(mode: AnalysisMode) {
    if (!commitPet()) return;
    setScreen(mode === 'birth' ? 'birth' : 'quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function interpret(mode: AnalysisMode, activePet: PetInfo, profile: ReturnType<typeof profileFromCounts>, bazi?: BaziResult) {
    if (requestLock.current) return;
    requestLock.current = true; setError(''); setScreen('loading'); window.scrollTo({ top: 0 });
    const fallback = createFallback(activePet, profile.primary, profile.secondary);
    try {
      const response = await fetch('/api/interpret', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          testId: createTestId(), pet: activePet, mode,
          analysis: { primary: profile.primary, secondary: profile.secondary, counts: profile.counts, percentages: profile.percentages, pillars: bazi?.pillars, yinYang: bazi?.yinYang },
        }),
      });
      if (!response.ok) throw new Error('解读服务暂时不可用');
      const payload = await response.json() as { interpretation: Interpretation; source: 'ai' | 'fallback' };
      if (!payload.interpretation || !Array.isArray(payload.interpretation.keywords) || payload.interpretation.keywords.length !== 3) throw new Error('解读结构不完整');
      setResult({ pet: activePet, mode, profile, bazi, interpretation: payload.interpretation, source: payload.source });
    } catch {
      setResult({ pet: activePet, mode, profile, bazi, interpretation: fallback, source: 'fallback' });
    } finally {
      setScreen('result');
    }
  }

  async function submitBirth(event: React.FormEvent) {
    event.preventDefault(); if (!pet) return;
    if (!birth.date || !birth.time || !birth.city.trim()) { setError('请完整填写出生日期、时间和城市。'); return; }
    try {
      const { calculateBazi } = await import('./lib/bazi');
      const bazi = calculateBazi(birth.date, birth.time);
      void interpret('birth', pet, bazi, bazi);
    } catch {
      setError('这份出生信息暂时无法计算四柱。我们不会编造结果，已为你切换到行为测试。');
      setQuizIndex(0); setAnswers({}); setScreen('quiz');
    }
  }

  function answerQuestion(element: ElementName) {
    const question = behaviorQuestions[quizIndex];
    const next = { ...answers, [question.id]: element }; setAnswers(next);
    if (quizIndex < behaviorQuestions.length - 1) { setQuizIndex((value) => value + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (!pet) return;
    const counts = emptyCounts(); Object.values(next).forEach((item) => { counts[item] += 1; });
    void interpret('behavior', pet, profileFromCounts(counts));
  }

  function previousQuestion() {
    if (quizIndex === 0) { setScreen('basic'); return; }
    setQuizIndex((value) => value - 1);
  }

  function reset() {
    if (savePreviewUrl) URL.revokeObjectURL(savePreviewUrl);
    setScreen('basic'); setPetDraft({ name: '', type: '猫咪', breedChoice: '', customBreed: '', gender: '' });
    setPet(null); setBirth({ date: '', time: '', city: '', timezone: 'UTC+8' }); setQuizIndex(0); setAnswers({}); setResult(null); setError(''); setShareNotice(''); setWechatGuide(false); setSavePreviewUrl(''); requestLock.current = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function closeSavePreview() {
    if (savePreviewUrl) URL.revokeObjectURL(savePreviewUrl);
    setSavePreviewUrl('');
  }

  async function saveImage() {
    if (!result || shareBusy) return; setShareBusy(true); setShareNotice('');
    try {
      const blob = await renderShareImage(result);
      if (prefersImagePreview()) {
        if (savePreviewUrl) URL.revokeObjectURL(savePreviewUrl);
        setSavePreviewUrl(URL.createObjectURL(blob)); setShareNotice('结果图已生成，长按图片即可保存。');
      } else {
        downloadBlob(blob, `${result.pet.name}-灵宠命书.png`); setShareNotice('结果图已生成并开始下载。');
      }
    }
    catch { setError('结果图生成失败，请稍后再试。'); }
    finally { setShareBusy(false); }
  }

  async function inviteFriend() {
    if (shareBusy) return; setShareBusy(true); setShareNotice('');
    const url = new URL('/', window.location.href).toString();
    const shareData = { title: '你家毛孩子是什么五行性格？', text: '输入出生信息或完成行为测试，生成它的专属灵宠命书。', url };
    try {
      if (navigator.share) {
        try { await navigator.share(shareData); setShareNotice('测试链接已交给系统分享。'); return; }
        catch (shareError) { if (shareError instanceof DOMException && shareError.name === 'AbortError') return; }
      }
      if (isWechat()) { setWechatGuide(true); setShareNotice('请使用微信右上角菜单转发测试链接。'); return; }
      const copied = await copyText(url);
      setShareNotice(copied ? '测试链接已复制，可以发给朋友啦。' : `请复制测试链接：${url}`);
    } catch (shareError) {
      if (shareError instanceof DOMException && shareError.name === 'AbortError') return;
      setError('分享没有成功，请稍后再试。');
    } finally { setShareBusy(false); }
  }

  return <div className="app-shell"><Brand /><main>
    {screen === 'basic' && <section className="panel intro-panel">
      <StepHeader eyebrow="第一步 · 认识它" title="先说说你家的小家伙" note="几项简单信息，就可以开始。" />
      <div className="form-grid">
        <label><span>宠物名字 <b>必填</b></span><input maxLength={20} placeholder="例如：糯米" value={petDraft.name} onChange={(e) => setPetDraft({ ...petDraft, name: e.target.value })} /></label>
        <div className="field"><span>宠物类型</span><div className="segmented">{(['猫咪', '狗狗', '其他'] as PetType[]).map((type) => <button key={type} type="button" className={petDraft.type === type ? 'active' : ''} onClick={() => setPetDraft({ ...petDraft, type, breedChoice: '', customBreed: '' })}>{type}</button>)}</div></div>
        <label><span>宠物品种 <b>必填</b></span><select value={petDraft.breedChoice} onChange={(e) => setPetDraft({ ...petDraft, breedChoice: e.target.value, customBreed: '' })}><option value="">请选择品种</option>{breeds[petDraft.type].map((breed) => <option key={breed}>{breed}</option>)}</select></label>
        {petDraft.breedChoice === '其他' && <label><span>填写品种</span><input maxLength={30} autoFocus placeholder="请输入宠物品种" value={petDraft.customBreed} onChange={(e) => setPetDraft({ ...petDraft, customBreed: e.target.value })} /></label>}
        <div className="field"><span>性别 <em>可选</em></span><div className="chips">{['弟弟', '妹妹', '不清楚'].map((gender) => <button type="button" key={gender} className={petDraft.gender === gender ? 'selected' : ''} onClick={() => setPetDraft({ ...petDraft, gender: petDraft.gender === gender ? '' : gender })}>{gender}</button>)}</div></div>
      </div>
      <div className="branch-box"><h2>你知道它准确的出生日期和时间吗？</h2><p>选择更适合你们的认识方式</p>
        <div className="branch-actions"><button className="branch-card primary" type="button" onClick={() => chooseMode('birth')}><span className="branch-icon">历</span><span><strong>知道，生成生辰命书</strong><small>用传统干支历法计算四柱五行</small></span><i>→</i></button>
        <button className="branch-card" type="button" onClick={() => chooseMode('behavior')}><span className="branch-icon green">察</span><span><strong>不确定，从日常行为认识它</strong><small>完成 10 道具体的行为选择</small></span><i>→</i></button></div>
      </div>{error && <p className="error" role="alert">{error}</p>}
    </section>}

    {screen === 'birth' && <section className="panel compact-panel"><button className="back" type="button" onClick={() => setScreen('basic')}>← 返回基本信息</button>
      <StepHeader eyebrow="生辰命书" title={`记录 ${pet?.name ?? '它'} 的出生时刻`} note="按填写地的当地标准时间计算，本版不校正真太阳时。" />
      <form className="form-grid" onSubmit={submitBirth}>
        <label><span>公历出生日期</span><input type="date" max={maxDate} required value={birth.date} onChange={(e) => setBirth({ ...birth, date: e.target.value })} /></label>
        <label><span>准确出生时间</span><input type="time" required value={birth.time} onChange={(e) => setBirth({ ...birth, time: e.target.value })} /></label>
        <label><span>出生城市</span><input maxLength={40} required placeholder="例如：上海" value={birth.city} onChange={(e) => setBirth({ ...birth, city: e.target.value })} /></label>
        <label><span>时区</span><select value={birth.timezone} onChange={(e) => setBirth({ ...birth, timezone: e.target.value })}><option>UTC+8</option><option>UTC+9</option><option>UTC+7</option><option>UTC+0</option><option>UTC-5</option><option>UTC-8</option></select></label>
        <p className="privacy-note">出生城市和原始出生时间只保留在当前页面；本版按所填当地标准时刻直接排盘，不会把这两项发送给 AI。</p>
        {error && <p className="error" role="alert">{error}</p>}<button className="cta" type="submit">排好四柱，生成命书</button>
      </form>
    </section>}

    {screen === 'quiz' && <section className="panel quiz-panel"><button className="back" type="button" onClick={previousQuestion}>← {quizIndex === 0 ? '返回基本信息' : '上一题'}</button>
      <div className="quiz-meta"><span>行为观察</span><strong>{String(quizIndex + 1).padStart(2, '0')} / {behaviorQuestions.length}</strong></div>
      <div className="progress"><i style={{ width: `${((quizIndex + 1) / behaviorQuestions.length) * 100}%` }} /></div>
      {error && <p className="error quiz-error" role="alert">{error}</p>}
      <h1 className="question">{behaviorQuestions[quizIndex].title}</h1><p className="subtitle">选最常出现、最像它的那个反应</p>
      <div className="options">{behaviorQuestions[quizIndex].options.map((option, index) => <button type="button" key={option.text} className={answers[behaviorQuestions[quizIndex].id] === option.element ? 'chosen' : ''} onClick={() => answerQuestion(option.element)}><span>{String.fromCharCode(65 + index)}</span>{option.text}<i>›</i></button>)}</div>
    </section>}

    {screen === 'loading' && <section className="panel loading-panel"><div className="seal-loader"><span>{pet?.name.slice(0, 1)}</span></div><p className="eyebrow">命书正在展开</p><h1>把线索轻轻串起来…</h1><p>正在整理五行气质与相处默契</p></section>}

    {screen === 'result' && result && <ResultView result={result} error={error} shareBusy={shareBusy} shareNotice={shareNotice} onInvite={inviteFriend} onSave={saveImage} onReset={reset} />}
  </main><footer>灵宠命书 · 一次温柔的陪伴观察</footer>
    {wechatGuide && <div className="modal-backdrop" role="presentation" onClick={() => setWechatGuide(false)}><div className="guide-modal" role="dialog" aria-modal="true" aria-labelledby="wechat-guide-title" onClick={(event) => event.stopPropagation()}><span className="corner-arrow">↗</span><p className="eyebrow">微信分享</p><h2 id="wechat-guide-title">点右上角菜单转发</h2><p>选择“发送给朋友”或“分享到朋友圈”，朋友打开后会从一份全新的测试开始。</p><button className="cta" type="button" onClick={() => setWechatGuide(false)}>知道了</button></div></div>}
    {savePreviewUrl && <div className="modal-backdrop image-backdrop" role="presentation" onClick={closeSavePreview}><div className="image-modal" role="dialog" aria-modal="true" aria-labelledby="save-image-title" onClick={(event) => event.stopPropagation()}><div><p className="eyebrow">保存我的命书</p><h2 id="save-image-title">长按图片保存到相册</h2></div><img src={savePreviewUrl} alt={`${result?.pet.name ?? '宠物'}的灵宠命书结果图`} /><button className="outline" type="button" onClick={closeSavePreview}>完成</button></div></div>}
  </div>;
}

function ResultView({ result, error, shareBusy, shareNotice, onInvite, onSave, onReset }: { result: FinalResult; error: string; shareBusy: boolean; shareNotice: string; onInvite: () => void; onSave: () => void; onReset: () => void }) {
  const basis = result.mode === 'birth' ? '分析依据：生辰信息与传统干支五行规则' : '分析依据：日常行为与五行性格模型';
  return <section className="result-wrap">
    <div className="result-hero"><div className="result-top"><div><p className="eyebrow">{result.pet.name} 的专属命书</p><p className="pet-meta">{result.pet.type} · {result.pet.breed}{result.pet.gender ? ` · ${result.pet.gender}` : ''}</p></div><div className="main-seal"><strong>{result.profile.primary}</strong><span>主五行</span></div></div>
      <h1>{result.interpretation.title}</h1><div className="basis-tag">{basis}</div><p className="secondary">辅助五行 <b>{result.profile.secondary}</b></p>
      <div className="keywords">{result.interpretation.keywords.map((word) => <span key={word}>{word}</span>)}</div><p className="summary">{result.interpretation.summary}</p>
    </div>

    {result.bazi && <div className="result-card bazi-card"><div className="card-title"><span>八字四柱</span><small>公历当地标准时间</small></div><div className="pillars">{([['年柱', result.bazi.pillars.year], ['月柱', result.bazi.pillars.month], ['日柱', result.bazi.pillars.day], ['时柱', result.bazi.pillars.hour]] as const).map(([label, value]) => <div key={label}><small>{label}</small><strong>{value[0]}</strong><strong>{value[1]}</strong></div>)}</div><p className="calculation-note">按填写地当地标准时间排盘，不校正真太阳时。</p></div>}

    <div className="result-card"><div className="card-title"><span>五行能量</span>{result.bazi && <small>阴 {result.bazi.yinYang.yin} · 阳 {result.bazi.yinYang.yang}</small>}</div><div className="energy-list">{elements.map((element) => <div className="energy-row" key={element}><b>{element}</b><div><i className={`energy-${element}`} style={{ width: `${Math.max(result.profile.percentages[element], 2)}%` }} /></div><span>{result.profile.percentages[element]}%</span></div>)}</div><p className="weak-note">偏弱五行：{result.profile.weak.join('、')}</p></div>

    <div className="reading-grid">
      <Reading icon="爱" title="表达爱的方式" text={result.interpretation.love_language} />
      <Reading icon="安" title="安全感来源" text={result.interpretation.security} />
      <Reading icon="界" title="小脾气与雷区" text={result.interpretation.temper} />
      <Reading icon="伴" title="主人的相处建议" text={result.interpretation.owner_advice} accent />
    </div>
    <blockquote><span>它的内心话</span><p>{result.interpretation.inner_voice}</p></blockquote>
    {result.source === 'fallback' && <p className="fallback-note">AI 此刻正在打盹，已用本地五行文案为你完整呈现。</p>}
    {shareNotice && <p className="success-note" role="status">{shareNotice}</p>}
    {error && <p className="error" role="alert">{error}</p>}
    <div className="result-actions"><button className="cta" type="button" disabled={shareBusy} onClick={onInvite}>{shareBusy ? '正在准备…' : '邀请朋友来测'}</button><button className="outline" type="button" disabled={shareBusy} onClick={onSave}>保存我的命书</button><button className="text-button" type="button" onClick={onReset}>再测一只</button></div>
    <p className="disclaimer">本命书结合传统文化模型与AI生成，仅供娱乐和陪伴观察，不构成医疗或行为诊断建议。</p>
  </section>;
}

function Reading({ icon, title, text, accent = false }: { icon: string; title: string; text: string; accent?: boolean }) {
  return <article className={`reading ${accent ? 'accent' : ''}`}><span className="mini-seal">{icon}</span><div><h3>{title}</h3><p>{text}</p></div></article>;
}

export default App;
