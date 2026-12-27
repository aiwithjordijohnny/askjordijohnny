import { CardGraphicConfig } from '../types';

interface DrawOptions {
  canvas: HTMLCanvasElement;
  config: CardGraphicConfig;
  targetWidth?: number;
}

export function drawCardToCanvas({ canvas, config, targetWidth = 1080 }: DrawOptions) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const layout = config.layout || 'editorial';

  // Determine aspect ratio dimensions
  let width = targetWidth;
  let height = targetWidth;
  if (config.aspect === '9:16') {
    height = Math.round(width * (16 / 9));
  } else if (config.aspect === '16:9') {
    height = Math.round(width * (9 / 16));
  }

  canvas.width = width;
  canvas.height = height;

  // Theme palettes
  let bgColor = '#121316';
  let cardBg = '#181A20';
  let textColor = '#FAF8F5';
  let accentColor = '#14B8A6';
  let mutedColor = '#949BA8';
  let quoteMarkColor = '#252932';
  let borderColor = '#282C36';

  if (config.theme === 'warm-cream') {
    bgColor = '#EFE9DF';
    cardBg = '#FAF8F5';
    textColor = '#191A1E';
    accentColor = '#0F766E';
    mutedColor = '#7A746B';
    quoteMarkColor = '#E6DDD2';
    borderColor = '#DFD5C7';
  } else if (config.theme === 'muted-teal') {
    bgColor = '#051C1A';
    cardBg = '#0C2B27';
    textColor = '#F2FAF9';
    accentColor = '#2DD4BF';
    mutedColor = '#74A8A2';
    quoteMarkColor = '#133B36';
    borderColor = '#16433E';
  } else if (config.theme === 'editorial') {
    bgColor = '#0A0B0E';
    cardBg = '#131418';
    textColor = '#FFFFFF';
    accentColor = '#E2DDD5';
    mutedColor = '#8D94A1';
    quoteMarkColor = '#20232B';
    borderColor = '#242832';
  } else if (config.theme === 'terracotta') {
    bgColor = '#180F0D';
    cardBg = '#251613';
    textColor = '#FAF4F2';
    accentColor = '#E07A5F';
    mutedColor = '#A8877F';
    quoteMarkColor = '#38201B';
    borderColor = '#3D231E';
  }

  // 1. Draw outer background
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  // Subtle ambient radial glow
  const glowGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.45,
    60,
    width * 0.5,
    height * 0.45,
    width * 0.75
  );
  glowGrad.addColorStop(0, `${accentColor}1C`);
  glowGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = glowGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Card bounds & surface
  const marginX = width * 0.07;
  const marginY = height * 0.07;
  const cardW = width - marginX * 2;
  const cardH = height - marginY * 2;
  const cardRadius = 24;

  ctx.save();
  ctx.beginPath();
  roundRect(ctx, marginX, marginY, cardW, cardH, cardRadius);
  ctx.fillStyle = cardBg;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = `${accentColor}2A`;
  ctx.stroke();
  ctx.restore();

  // 3. Clean and prepare text
  const rawText = config.text ? config.text.trim() : '';
  const cleanQuoteText = rawText.replace(/^["“\s]+|["”\s]+$/g, '').trim();
  const wordCount = cleanQuoteText.split(/\s+/).filter(Boolean).length;
  const kickerText = (config.title ? config.title.trim().toUpperCase() : 'ASK JORDI JOHNNY');

  // Compute adaptive font size based on word count and user setting
  let baseFontSize = 52;
  if (wordCount <= 10) {
    baseFontSize = config.fontSize === 'sm' ? 44 : config.fontSize === 'lg' ? 66 : 56;
  } else if (wordCount <= 18) {
    baseFontSize = config.fontSize === 'sm' ? 38 : config.fontSize === 'lg' ? 56 : 48;
  } else if (wordCount <= 28) {
    baseFontSize = config.fontSize === 'sm' ? 32 : config.fontSize === 'lg' ? 46 : 40;
  } else {
    baseFontSize = config.fontSize === 'sm' ? 26 : config.fontSize === 'lg' ? 36 : 32;
  }

  // Adjust for 16:9 banner aspect ratio if needed
  if (config.aspect === '16:9') {
    baseFontSize = Math.round(baseFontSize * 0.82);
  }

  const lineHeight = Math.round(baseFontSize * 1.44);

  // 4. Render distinct layouts
  if (layout === 'minimal-frame') {
    // --- LAYOUT: MINIMALIST FRAME ---
    // Inset border frame
    const inset = 32;
    ctx.save();
    ctx.strokeStyle = `${borderColor}CC`;
    ctx.lineWidth = 1;
    ctx.strokeRect(marginX + inset, marginY + inset, cardW - inset * 2, cardH - inset * 2);

    // Corner tick accents
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2;
    const tickLen = 14;
    // Top-left
    ctx.beginPath();
    ctx.moveTo(marginX + inset - 4, marginY + inset);
    ctx.lineTo(marginX + inset + tickLen, marginY + inset);
    ctx.moveTo(marginX + inset, marginY + inset - 4);
    ctx.lineTo(marginX + inset, marginY + inset + tickLen);
    ctx.stroke();
    // Bottom-right
    ctx.beginPath();
    ctx.moveTo(marginX + cardW - inset + 4, marginY + cardH - inset);
    ctx.lineTo(marginX + cardW - inset - tickLen, marginY + cardH - inset);
    ctx.moveTo(marginX + cardW - inset, marginY + cardH - inset + 4);
    ctx.lineTo(marginX + cardW - inset, marginY + cardH - inset - tickLen);
    ctx.stroke();
    ctx.restore();

    // Kicker
    const kickerY = marginY + inset + 52;
    ctx.save();
    ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = accentColor;
    ctx.letterSpacing = '3px';
    ctx.fillText(`• ${kickerText} •`, marginX + inset + 40, kickerY);
    ctx.restore();

    // Wrap quote text
    ctx.save();
    ctx.font = `400 ${baseFontSize}px "Fraunces", Georgia, serif`;
    const maxTextW = cardW - inset * 2 - 80;
    const lines = wrapTextWithBreaks(ctx, `“${cleanQuoteText}”`, maxTextW);
    const totalTextH = lines.length * lineHeight;

    const availableH = cardH - inset * 2 - 140;
    const startY = marginY + inset + 80 + Math.max(20, (availableH - totalTextH) / 2);

    ctx.fillStyle = textColor;
    lines.forEach((line, i) => {
      ctx.fillText(line, marginX + inset + 40, startY + i * lineHeight);
    });
    ctx.restore();

    // Footer
    const footerY = marginY + cardH - inset - 36;
    if (config.attribution) {
      ctx.save();
      ctx.font = '500 19px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = mutedColor;
      ctx.fillText(`— ${config.attribution}`, marginX + inset + 40, footerY);
      ctx.restore();
    }
    if (config.showBranding) {
      ctx.save();
      ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = accentColor;
      ctx.textAlign = 'right';
      ctx.fillText('askjordijohnny.app', marginX + cardW - inset - 40, footerY);
      ctx.restore();
    }

  } else if (layout === 'bold-poster') {
    // --- LAYOUT: BOLD STATEMENT POSTER ---
    // Giant stylized background quote mark watermark
    ctx.save();
    ctx.font = 'italic 260px "Fraunces", Georgia, serif';
    ctx.fillStyle = quoteMarkColor;
    ctx.globalAlpha = 0.55;
    ctx.fillText('“', marginX + 40, marginY + 230);
    ctx.restore();

    // Left accent vertical bar
    const barX = marginX + 54;
    const contentPadLeft = 32;

    // Kicker
    ctx.save();
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = accentColor;
    ctx.letterSpacing = '2.5px';
    ctx.fillText(kickerText, barX + contentPadLeft, marginY + 84);
    ctx.restore();

    // Text wrapping
    ctx.save();
    ctx.font = `600 ${baseFontSize}px "Fraunces", Georgia, serif`;
    const maxTextW = cardW - 140;
    const lines = wrapTextWithBreaks(ctx, `“${cleanQuoteText}”`, maxTextW);
    const totalTextH = lines.length * lineHeight;

    const contentMiddleY = marginY + 120 + Math.max(20, (cardH - 240 - totalTextH) / 2);

    // Draw vertical accent bar matching text height
    ctx.save();
    ctx.fillStyle = accentColor;
    ctx.fillRect(barX, contentMiddleY - baseFontSize * 0.75, 4, totalTextH + baseFontSize * 0.4);
    ctx.restore();

    ctx.fillStyle = textColor;
    lines.forEach((line, i) => {
      ctx.fillText(line, barX + contentPadLeft, contentMiddleY + i * lineHeight);
    });
    ctx.restore();

    // Footer
    const footerY = marginY + cardH - 58;
    if (config.attribution) {
      ctx.save();
      ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = mutedColor;
      ctx.fillText(`— ${config.attribution}`, barX + contentPadLeft, footerY);
      ctx.restore();
    }
    if (config.showBranding) {
      ctx.save();
      ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = accentColor;
      ctx.textAlign = 'right';
      ctx.fillText('ASK JORDI JOHNNY', marginX + cardW - 54, footerY);
      ctx.restore();
    }

  } else if (layout === 'warm-literary') {
    // --- LAYOUT: WARM LITERARY BOOKPLATE ---
    // Centered composition with decorative flourish rules
    const centerX = width / 2;

    // Top flourish rule
    const topRuleY = marginY + 82;
    drawFlourishRule(ctx, centerX, topRuleY, cardW * 0.48, accentColor);

    // Centered Kicker
    ctx.save();
    ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = accentColor;
    ctx.textAlign = 'center';
    ctx.letterSpacing = '3px';
    ctx.fillText(kickerText, centerX, topRuleY + 36);
    ctx.restore();

    // Text wrapping with centered alignment
    ctx.save();
    ctx.font = `italic 400 ${baseFontSize}px "Fraunces", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = textColor;

    const maxTextW = cardW - 130;
    const lines = wrapTextWithBreaks(ctx, `“${cleanQuoteText}”`, maxTextW);
    const totalTextH = lines.length * lineHeight;

    const startY = marginY + 160 + Math.max(10, (cardH - 300 - totalTextH) / 2);

    lines.forEach((line, i) => {
      ctx.fillText(line, centerX, startY + i * lineHeight);
    });
    ctx.restore();

    // Bottom flourish rule
    const bottomRuleY = marginY + cardH - 120;
    drawFlourishRule(ctx, centerX, bottomRuleY, cardW * 0.38, `${accentColor}88`);

    // Centered Attribution
    if (config.attribution) {
      ctx.save();
      ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = mutedColor;
      ctx.textAlign = 'center';
      ctx.fillText(`— ${config.attribution} —`, centerX, bottomRuleY + 40);
      ctx.restore();
    }

    if (config.showBranding) {
      ctx.save();
      ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = `${accentColor}CC`;
      ctx.textAlign = 'center';
      ctx.letterSpacing = '1px';
      ctx.fillText('askjordijohnny.app', centerX, marginY + cardH - 34);
      ctx.restore();
    }

  } else {
    // --- DEFAULT LAYOUT: CLASSIC EDITORIAL ---
    // Decorative watermark quotation mark
    ctx.save();
    ctx.font = 'italic 160px "Fraunces", Georgia, serif';
    ctx.fillStyle = quoteMarkColor;
    ctx.fillText('“', marginX + 48, marginY + 150);
    ctx.restore();

    // Kicker
    ctx.save();
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = accentColor;
    ctx.letterSpacing = '2px';
    ctx.fillText(kickerText, marginX + 54, marginY + 82);
    ctx.restore();

    // Text
    ctx.save();
    ctx.font = `400 ${baseFontSize}px "Fraunces", Georgia, serif`;
    ctx.fillStyle = textColor;

    const maxTextW = cardW - 110;
    const lines = wrapTextWithBreaks(ctx, `“${cleanQuoteText}”`, maxTextW);
    const totalTextH = lines.length * lineHeight;

    // Centered vertically inside card body
    const availableH = cardH - 240;
    const startY = marginY + 140 + Math.max(15, (availableH - totalTextH) / 2);

    lines.forEach((line, i) => {
      ctx.fillText(line, marginX + 54, startY + i * lineHeight);
    });
    ctx.restore();

    // Subtle decorative rule above attribution
    const ruleY = startY + totalTextH + 34;
    if (ruleY < marginY + cardH - 85) {
      ctx.save();
      ctx.strokeStyle = `${accentColor}55`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(marginX + 54, ruleY);
      ctx.lineTo(marginX + 104, ruleY);
      ctx.stroke();
      ctx.restore();
    }

    // Footer Attribution & Branding
    const footerY = marginY + cardH - 58;
    if (config.attribution) {
      ctx.save();
      ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = mutedColor;
      ctx.fillText(`— ${config.attribution}`, marginX + 54, footerY);
      ctx.restore();
    }

    if (config.showBranding) {
      ctx.save();
      ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = accentColor;
      ctx.textAlign = 'right';
      ctx.fillText('askjordijohnny.app', marginX + cardW - 54, footerY);
      ctx.restore();
    }
  }
}

// Draw a decorative literary flourish rule (line with diamond center)
function drawFlourishRule(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  ruleWidth: number,
  color: string
) {
  const half = ruleWidth / 2;
  const gap = 16;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;

  // Left segment
  ctx.beginPath();
  ctx.moveTo(cx - half, y);
  ctx.lineTo(cx - gap, y);
  ctx.stroke();

  // Right segment
  ctx.beginPath();
  ctx.moveTo(cx + gap, y);
  ctx.lineTo(cx + half, y);
  ctx.stroke();

  // Centered diamond
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, y - 4);
  ctx.lineTo(cx + 4, y);
  ctx.lineTo(cx, y + 4);
  ctx.lineTo(cx - 4, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  if (w < 2 * r) r = w / 2;
  if (h < 2 * r) r = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Wrap text respecting explicit newline \n breaks from the user
function wrapTextWithBreaks(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const allLines: string[] = [];

  for (const paragraph of paragraphs) {
    if (!paragraph.trim()) {
      continue;
    }
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;

    let currentLine = words[0];

    for (let i = 1; i < words.length; i++) {
      const word = words[i];
      const testLine = `${currentLine} ${word}`;
      const metrics = ctx.measureText(testLine);
      if (metrics.width < maxWidth) {
        currentLine = testLine;
      } else {
        allLines.push(currentLine);
        currentLine = word;
      }
    }
    if (currentLine) {
      allLines.push(currentLine);
    }
  }

  return allLines.length > 0 ? allLines : [text];
}
