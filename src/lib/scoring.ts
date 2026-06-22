import { elements, type ElementName, type ElementProfile } from '../types';

export function profileFromCounts(counts: Record<ElementName, number>): ElementProfile {
  const total = elements.reduce((sum, item) => sum + counts[item], 0) || 1;
  const ranked = [...elements].sort((a, b) => counts[b] - counts[a] || elements.indexOf(a) - elements.indexOf(b));
  const minimum = Math.min(...elements.map((item) => counts[item]));
  const raw = elements.map((item) => Math.round((counts[item] / total) * 100));
  const delta = 100 - raw.reduce((sum, value) => sum + value, 0);
  raw[0] += delta;
  return {
    counts,
    percentages: Object.fromEntries(elements.map((item, index) => [item, raw[index]])) as Record<ElementName, number>,
    primary: ranked[0],
    secondary: ranked[1],
    weak: elements.filter((item) => counts[item] === minimum),
  };
}
