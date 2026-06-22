import { describe, expect, it } from 'vitest';
import { behaviorQuestions } from '../data/behaviorQuestions';
import { calculateBazi } from './bazi';
import { profileFromCounts } from './scoring';

describe('确定性五行规则', () => {
  it('10 道题均各有五个不重复的五行选项', () => {
    expect(behaviorQuestions).toHaveLength(10);
    behaviorQuestions.forEach((question) => {
      expect(question.options).toHaveLength(5);
      expect(new Set(question.options.map((option) => option.element)).size).toBe(5);
    });
  });

  it('相同分数总是得到相同排序与百分比', () => {
    const input = { 木: 2, 火: 2, 土: 2, 金: 2, 水: 2 } as const;
    const first = profileFromCounts({ ...input });
    const second = profileFromCounts({ ...input });
    expect(first).toEqual(second);
    expect(first.primary).toBe('木');
    expect(first.secondary).toBe('火');
    expect(Object.values(first.percentages).reduce((sum, value) => sum + value, 0)).toBe(100);
  });

  it('使用历法库得到已知四柱并统计八字八个字', () => {
    const result = calculateBazi('2024-02-10', '12:00');
    expect(result.pillars).toEqual({ year: '甲辰', month: '丙寅', day: '甲辰', hour: '庚午' });
    expect(Object.values(result.counts).reduce((sum, value) => sum + value, 0)).toBe(8);
    expect(result.yinYang.yin + result.yinYang.yang).toBe(8);
  });
});
