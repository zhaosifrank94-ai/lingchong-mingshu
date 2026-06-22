import type { ElementName, Interpretation, PetInfo } from '../types.js';

const voices: Record<ElementName, Omit<Interpretation, 'title' | 'summary' | 'inner_voice'>> = {
  木: { keywords: ['好奇', '有主见', '爱探索'], love_language: '拉你加入它的新发现，把“我们一起去看看”当作亲近。', security: '有选择、有空间，也有你稳定地在身后回应。', temper: '不喜欢被反复阻止；精力没出口时，可能自己开辟“新项目”。', owner_advice: '每天留一段可以自主探索的时间，再用简单规则帮它收尾。' },
  火: { keywords: ['热烈', '直率', '感染力'], love_language: '把开心毫无保留地递给你，靠近、呼唤和邀请都很直接。', security: '及时的回应和充足互动，会让它确认自己被看见。', temper: '情绪来得快，忽视太久容易加大音量，但通常也很快翻篇。', owner_advice: '先回应它的热情，再用短而清楚的节奏引导它安静下来。' },
  土: { keywords: ['安稳', '体贴', '有耐心'], love_language: '不抢镜地陪着你，把守候和日常小仪式当作爱。', security: '熟悉的作息、气味和可靠陪伴，是它心里的软垫。', temper: '能包容不少变化，但积累太久也会用固执表达不舒服。', owner_advice: '保持吃饭、休息和互动的大致规律，改变时给它一点预告。' },
  金: { keywords: ['清醒', '讲究', '边界感'], love_language: '用克制但准确的靠近表达信任，每一次主动都很有分量。', security: '清楚的规则、可预测的边界，以及不被强行打扰。', temper: '对越界和混乱格外敏感，催得越急，越可能把门关上。', owner_advice: '尊重它说“不”的信号，用固定口令和一致规则建立默契。' },
  水: { keywords: ['敏锐', '安静', '有灵气'], love_language: '默默记住你的情绪和习惯，在恰好的时刻靠近。', security: '一个能退回去的小空间，加上不逼迫的耐心等待。', temper: '受惊或被追问时容易把情绪藏起来，需要更久才重新靠近。', owner_advice: '把选择权留给它，用轻声邀请代替突然抱起或持续追逐。' },
};

export function createFallback(pet: PetInfo, primary: ElementName, secondary: ElementName): Interpretation {
  const base = voices[primary];
  return {
    title: `${primary}韵·温柔巡游者`,
    summary: `${pet.name}的主调是${primary}，又带着一点${secondary}的气息。它有自己的节奏，也会认真观察你如何回应；那些看似普通的小动作，常常就是它在建立默契。`,
    ...base,
    inner_voice: `“我有我的小规矩，也一直把你放在心上。看懂我的信号，我们就会越来越合拍。”`,
  };
}
