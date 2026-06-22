export const elements = ['木', '火', '土', '金', '水'] as const;
export type ElementName = (typeof elements)[number];

export type PetType = '猫咪' | '狗狗' | '其他';
export type AnalysisMode = 'birth' | 'behavior';

export interface PetInfo {
  name: string;
  type: PetType;
  breed: string;
  gender?: string;
}

export interface ElementProfile {
  counts: Record<ElementName, number>;
  percentages: Record<ElementName, number>;
  primary: ElementName;
  secondary: ElementName;
  weak: ElementName[];
}

export interface BaziResult extends ElementProfile {
  pillars: { year: string; month: string; day: string; hour: string };
  yinYang: { yin: number; yang: number };
}

export interface Interpretation {
  title: string;
  summary: string;
  keywords: [string, string, string];
  love_language: string;
  security: string;
  temper: string;
  owner_advice: string;
  inner_voice: string;
}

export interface FinalResult {
  pet: PetInfo;
  mode: AnalysisMode;
  profile: ElementProfile;
  bazi?: BaziResult;
  interpretation: Interpretation;
  source: 'ai' | 'fallback';
}
