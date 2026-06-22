import type { ElementName } from '../types';

export interface BehaviorOption { text: string; element: ElementName }
export interface BehaviorQuestion { id: string; title: string; options: BehaviorOption[] }

export const behaviorQuestions: BehaviorQuestion[] = [
  { id: 'new-place', title: '到了陌生环境，它通常会……', options: [
    { text: '马上四处探索，每个角落都要看看', element: '木' },
    { text: '兴奋地跑跳，迫不及待和人互动', element: '火' },
    { text: '先待在主人身边，慢慢适应', element: '土' },
    { text: '保持距离，认真观察安全边界', element: '金' },
    { text: '悄悄找个隐蔽处，等安静后再行动', element: '水' },
  ]},
  { id: 'guests', title: '家里来了不熟悉的客人，它会……', options: [
    { text: '绕着客人闻闻看看，主动了解新朋友', element: '木' },
    { text: '热情迎接，努力成为全场焦点', element: '火' },
    { text: '陪在旁边，气氛熟了才靠近', element: '土' },
    { text: '礼貌但有边界，不喜欢被贸然触碰', element: '金' },
    { text: '躲起来暗中观察，客人走后才出现', element: '水' },
  ]},
  { id: 'toy', title: '面对一个新玩具，它最可能……', options: [
    { text: '研究不同玩法，很快开发新花样', element: '木' },
    { text: '立刻扑上去，玩得热火朝天', element: '火' },
    { text: '等主人一起玩，喜欢稳定的互动', element: '土' },
    { text: '先检查材质和声音，再精准出手', element: '金' },
    { text: '观察很久，趁没人注意时偷偷玩', element: '水' },
  ]},
  { id: 'meal', title: '吃饭时间突然改变，它会……', options: [
    { text: '去找食物或主人，主动解决问题', element: '木' },
    { text: '大声催饭，情绪写在脸上', element: '火' },
    { text: '在饭碗旁耐心守候，相信饭会来', element: '土' },
    { text: '准点提醒，一套流程一步不能少', element: '金' },
    { text: '表面安静，暗地里持续盯着你的动静', element: '水' },
  ]},
  { id: 'sad-owner', title: '当你情绪低落时，它常常……', options: [
    { text: '叼来玩具或拉你出门，想带你换心情', element: '木' },
    { text: '使出浑身解数逗你，热烈地贴贴', element: '火' },
    { text: '安静靠在你身边，用陪伴托住你', element: '土' },
    { text: '守在不远处，适时靠近又尊重空间', element: '金' },
    { text: '悄悄观察你，用只有你们懂的方式靠近', element: '水' },
  ]},
  { id: 'alone', title: '独自在家时，它大多会……', options: [
    { text: '巡逻探索，给自己安排许多小任务', element: '木' },
    { text: '精力无处释放，偶尔制造一点“惊喜”', element: '火' },
    { text: '在熟悉的位置睡觉，按日常节奏等待', element: '土' },
    { text: '遵守自己的作息，环境保持得很整齐', element: '金' },
    { text: '安静独处，留意门外每一点声音', element: '水' },
  ]},
  { id: 'rest', title: '休息时被打扰，它通常会……', options: [
    { text: '换个地方继续睡，很快翻篇', element: '木' },
    { text: '立刻表达不满，来得快去得也快', element: '火' },
    { text: '忍一忍，调整姿势接着陪你', element: '土' },
    { text: '明确警告：请尊重我的休息规则', element: '金' },
    { text: '默默离开，之后暂时不想理人', element: '水' },
  ]},
  { id: 'pets', title: '和其他宠物相处时，它更像……', options: [
    { text: '主动发起游戏，带着大家一起探索', element: '木' },
    { text: '快速熟络，玩起来毫不拘谨', element: '火' },
    { text: '性格温和，愿意共享空间和资源', element: '土' },
    { text: '边界清晰，熟悉规则后和平相处', element: '金' },
    { text: '谨慎试探，建立信任需要一点时间', element: '水' },
  ]},
  { id: 'attention', title: '想吸引你注意时，它会……', options: [
    { text: '不断提出新活动：开门、玩耍、出发', element: '木' },
    { text: '叫你、蹭你、跳到眼前，存在感拉满', element: '火' },
    { text: '靠着你或把爪子轻轻放在你身上', element: '土' },
    { text: '在固定位置等你，给出明确的小信号', element: '金' },
    { text: '远远注视，等你主动发现它的心思', element: '水' },
  ]},
  { id: 'activity', title: '它最享受哪一种日常？', options: [
    { text: '散步、探索或学习新技能', element: '木' },
    { text: '追逐、疯跑和热闹互动', element: '火' },
    { text: '晒太阳、陪伴家人和规律吃饭', element: '土' },
    { text: '梳理毛发、定点游戏和有序作息', element: '金' },
    { text: '安静观察、藏匿游戏或独处发呆', element: '水' },
  ]},
];
