import type { FinalResult } from '../types';

const colors = { paper: '#F7F1E7', ink: '#27251F', red: '#A93A2D', green: '#315F53', soft: '#E8DDCC' };

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius: number) {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.closePath(); ctx.fill();
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines = 3) {
  const chars = [...text]; const lines: string[] = []; let line = '';
  for (const char of chars) {
    if (ctx.measureText(line + char).width > maxWidth && line) { lines.push(line); line = char; }
    else line += char;
    if (lines.length === maxLines) break;
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines && chars.join('').length > lines.join('').length) lines[maxLines - 1] = lines[maxLines - 1].slice(0, -1) + '…';
  return lines;
}

export async function renderShareImage(result: FinalResult): Promise<Blob> {
  const canvas = document.createElement('canvas'); canvas.width = 1080; canvas.height = 1440;
  const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('浏览器不支持 Canvas');
  ctx.fillStyle = colors.paper; ctx.fillRect(0, 0, 1080, 1440);
  ctx.strokeStyle = '#D9CDBB'; ctx.lineWidth = 2; ctx.strokeRect(48, 48, 984, 1344);
  ctx.strokeStyle = colors.red; ctx.lineWidth = 5; ctx.strokeRect(66, 66, 948, 1308);

  ctx.fillStyle = colors.green; ctx.font = '600 28px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('灵 宠 命 书', 110, 145);
  ctx.fillStyle = colors.ink; ctx.font = '700 58px system-ui, sans-serif'; ctx.fillText(result.pet.name, 110, 250);
  ctx.fillStyle = '#6E695F'; ctx.font = '28px system-ui, sans-serif'; ctx.fillText(`${result.pet.type} · ${result.pet.breed}`, 112, 302);

  ctx.fillStyle = colors.red; roundedRect(ctx, 720, 126, 228, 228, 8);
  ctx.fillStyle = colors.paper; ctx.textAlign = 'center'; ctx.font = '900 126px serif'; ctx.fillText(result.profile.primary, 834, 287);
  ctx.font = '22px system-ui, sans-serif'; ctx.fillText('主 五 行', 834, 335);

  ctx.textAlign = 'left'; ctx.fillStyle = colors.ink; ctx.font = '700 44px system-ui, sans-serif';
  ctx.fillText(result.interpretation.title, 110, 440);
  ctx.fillStyle = colors.green; ctx.font = '600 28px system-ui, sans-serif';
  ctx.fillText(`主五行 ${result.profile.primary}  ·  辅助五行 ${result.profile.secondary}`, 110, 500);

  result.interpretation.keywords.forEach((keyword, index) => {
    ctx.fillStyle = index === 0 ? '#E5ECE7' : colors.soft; roundedRect(ctx, 110 + index * 280, 560, 240, 68, 8);
    ctx.fillStyle = colors.ink; ctx.font = '600 28px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(keyword, 230 + index * 280, 604);
  });

  ctx.textAlign = 'left'; ctx.fillStyle = colors.red; ctx.font = '700 26px system-ui, sans-serif'; ctx.fillText('它想对你说', 110, 746);
  ctx.fillStyle = colors.ink; ctx.font = '500 40px system-ui, sans-serif';
  wrap(ctx, result.interpretation.inner_voice, 830, 4).forEach((line, index) => ctx.fillText(line, 110, 818 + index * 62));

  ctx.strokeStyle = '#CFC2AF'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(110, 1110); ctx.lineTo(970, 1110); ctx.stroke();
  ctx.fillStyle = '#6E695F'; ctx.font = '24px system-ui, sans-serif';
  ctx.fillText(result.mode === 'birth' ? '分析依据：生辰信息与传统干支五行规则' : '分析依据：日常行为与五行性格模型', 110, 1170);
  ctx.fillStyle = colors.green; ctx.font = '700 34px system-ui, sans-serif'; ctx.fillText('灵宠命书', 110, 1300);
  ctx.fillStyle = '#817A70'; ctx.font = '22px system-ui, sans-serif'; ctx.fillText('读懂它的小脾气，也读懂它的爱', 110, 1342);

  return await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('图片生成失败')), 'image/png'));
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = filename;
  link.style.display = 'none'; document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
