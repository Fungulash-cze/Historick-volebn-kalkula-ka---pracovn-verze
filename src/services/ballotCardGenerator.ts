import { ElectionYear, PartyScore } from '../types.ts';

export interface BallotCardOptions {
  year: ElectionYear;
  quizMode: 'standard' | 'expanded';
  scores: PartyScore[];
}

const FONT_SERIF = '"Newsreader", Georgia, "Times New Roman", serif';
const FONT_SANS = '"Instrument Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

const SITE_DOMAIN = 'historickakalkulacka.cz';

async function ensureFontsLoaded(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  try {
    await Promise.allSettled([
      document.fonts.ready,
      document.fonts.load('700 84px "Newsreader"'),
      document.fonts.load('600 28px "Instrument Sans"'),
      document.fonts.load('700 30px "Instrument Sans"'),
      document.fonts.load('400 18px "Instrument Sans"'),
      document.fonts.load('700 104px "JetBrains Mono"'),
      document.fonts.load('600 22px "JetBrains Mono"')
    ]);
  } catch {
    // Fallback to system fonts if Font Loading API fails
  }
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        lines.push(word);
        current = '';
      }
      if (lines.length === maxLines - 1) {
        const remaining = [current, ...words.slice(i + 1)].filter(Boolean).join(' ');
        if (remaining) {
          lines.push(truncateText(ctx, remaining, maxWidth));
        }
        return lines;
      }
    }
  }

  if (current) {
    lines.push(truncateText(ctx, current, maxWidth));
  }
  return lines.slice(0, maxLines);
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1).trimEnd();
  }
  return `${trimmed}…`;
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  tracking: number,
  align: 'left' | 'right' = 'left'
): void {
  const chars = Array.from(text);
  const totalWidth =
    chars.reduce((acc, ch) => acc + ctx.measureText(ch).width, 0) +
    Math.max(0, chars.length - 1) * tracking;

  let cursorX = align === 'right' ? x - totalWidth : x;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';

  for (const ch of chars) {
    ctx.fillText(ch, cursorX, y);
    cursorX += ctx.measureText(ch).width + tracking;
  }

  ctx.textAlign = prevAlign;
}

function getTopAndBottomScores(scores: PartyScore[]): {
  topScores: PartyScore[];
  bottomScores: PartyScore[];
} {
  const topScores = scores.slice(0, 3);
  const remaining = scores.slice(topScores.length);
  const bottomScores = remaining.slice(-3).reverse();
  return { topScores, bottomScores };
}

function slugifyParty(shortName: string): string {
  return shortName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Vygeneruje minimalistickou čtvercovou kartu výsledku (1080 × 1080 px)
 * sladěnou s ostrohranným redakčním designem kalkulačky.
 */
export async function generateBallotCardCanvas(
  options: BallotCardOptions
): Promise<HTMLCanvasElement> {
  const { year, scores } = options;

  await ensureFontsLoaded();

  const W = 1080;
  const H = 1080;
  const padX = 80;
  const contentW = W - padX * 2; // 920

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Nelze inicializovat 2D plátno pro vygenerování karty výsledku.');
  }

  const topMatch = scores[0];
  if (!topMatch) {
    throw new Error('Chybí výsledky pro vygenerování karty.');
  }

  const accentColor = topMatch.party.color || '#18181B';
  const { topScores, bottomScores } = getTopAndBottomScores(scores);

  // 1. Čisté bílé pozadí + jemný vnější rám + horní akcentní linka v barvě vítězné strany
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, W - 2, H - 2);

  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 0, W, 12);

  // 2. Horní informační lišta (minimum textu)
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#18181B';
  ctx.font = `600 21px ${FONT_MONO}`;
  drawTrackedText(ctx, `VOLBY ${year}`, padX, 74, 2.2, 'left');

  ctx.fillStyle = '#71717A';
  ctx.font = `600 18px ${FONT_SANS}`;
  drawTrackedText(ctx, 'HISTORICKÁ VOLEBNÍ KALKULAČKA', W - padX, 74, 2.0, 'right');

  // Hairline oddělovač pod hlavičkou
  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, 114);
  ctx.lineTo(W - padX, 114);
  ctx.stroke();

  // 3. Hlavní sekce — Koho bych volil/a
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#71717A';
  ctx.font = `600 20px ${FONT_SANS}`;
  drawTrackedText(ctx, `V ROCE ${year} BYCH VOLIL/A`, padX, 158, 2.2, 'left');

  // Procento shody vpravo (velká tabulková typografie)
  const heroPctText = `${topMatch.matchPercentage} %`;
  ctx.font = `700 102px ${FONT_MONO}`;
  const heroPctWidth = ctx.measureText(heroPctText).width;

  ctx.fillStyle = '#18181B';
  ctx.textAlign = 'right';
  ctx.fillText(heroPctText, W - padX, 194);

  // Název vítězné strany vlevo (Newsreader serif)
  const heroMaxTitleW = contentW - heroPctWidth - 40;
  let heroFontSize = 84;
  ctx.font = `700 ${heroFontSize}px ${FONT_SERIF}`;
  while (ctx.measureText(topMatch.party.shortName).width > heroMaxTitleW && heroFontSize > 48) {
    heroFontSize -= 4;
    ctx.font = `700 ${heroFontSize}px ${FONT_SERIF}`;
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#18181B';
  ctx.fillText(topMatch.party.shortName, padX, 200);

  // Plný název vítězné strany pod zkratkou (max 2 řádky)
  ctx.font = `500 25px ${FONT_SANS}`;
  ctx.fillStyle = '#52525B';
  const fullNameLines = wrapTextLines(ctx, topMatch.party.fullName, heroMaxTitleW, 2);
  let fullNameY = 200 + heroFontSize + 14;
  for (const line of fullNameLines) {
    ctx.fillText(line, padX, fullNameY);
    fullNameY += 34;
  }

  // Ostrohranný pruh shody vítězné strany
  const heroBarY = 398;
  const heroBarH = 14;
  ctx.fillStyle = '#F4F4F5';
  ctx.fillRect(padX, heroBarY, contentW, heroBarH);

  const heroFillW = Math.max(12, Math.round((topMatch.matchPercentage / 100) * contentW));
  ctx.fillStyle = accentColor;
  ctx.fillRect(padX, heroBarY, heroFillW, heroBarH);

  // Hairline oddělovač před porovnáním
  const splitTopY = 462;
  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, splitTopY);
  ctx.lineTo(W - padX, splitTopY);
  ctx.stroke();

  // 4. Dvousloupcové srovnání: Největší shoda × Nejmenší shoda
  const colGap = 72;
  const colW = (contentW - colGap) / 2; // 424
  const leftColX = padX;
  const rightColX = padX + colW + colGap;

  // Jemná svislá dělící linka uprostřed
  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(W / 2, splitTopY + 34);
  ctx.lineTo(W / 2, 926);
  ctx.stroke();

  const drawScoreColumn = (
    title: string,
    items: PartyScore[],
    colX: number,
    isHighest: boolean
  ) => {
    const headerY = splitTopY + 42;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.font = `700 18px ${FONT_SANS}`;
    ctx.fillStyle = isHighest ? '#18181B' : '#71717A';
    drawTrackedText(ctx, title, colX, headerY, 2.2, 'left');

    let rowY = headerY + 56;
    const rowStep = 128;

    items.forEach((item) => {
      const pctText = `${item.matchPercentage} %`;

      // Barevný obdélníkový ukazatel strany
      ctx.fillStyle = item.party.color || '#71717A';
      if (!isHighest) {
        ctx.globalAlpha = 0.72;
      }
      ctx.fillRect(colX, rowY + 4, 8, 28);
      ctx.globalAlpha = 1;

      // Procento vpravo ve sloupci
      ctx.font = `700 28px ${FONT_MONO}`;
      ctx.fillStyle = isHighest ? '#18181B' : '#52525B';
      ctx.textAlign = 'right';
      const pctW = ctx.measureText(pctText).width;
      ctx.fillText(pctText, colX + colW, rowY + 2);

      // Zkratka strany vlevo
      ctx.font = `700 30px ${FONT_SANS}`;
      ctx.fillStyle = '#18181B';
      ctx.textAlign = 'left';
      const maxShortW = colW - pctW - 34;
      const shortDisplay = truncateText(ctx, item.party.shortName, maxShortW);
      ctx.fillText(shortDisplay, colX + 20, rowY);

      // Plný název strany (1 řádek, tlumeně)
      ctx.font = `400 18px ${FONT_SANS}`;
      ctx.fillStyle = '#71717A';
      const fullDisplay = truncateText(ctx, item.party.fullName, colW - 20);
      ctx.fillText(fullDisplay, colX + 20, rowY + 41);

      // Tenký ostrohranný bar
      const barY = rowY + 76;
      const barH = 8;
      ctx.fillStyle = '#F4F4F5';
      ctx.fillRect(colX, barY, colW, barH);

      const barFillW = Math.max(6, Math.round((item.matchPercentage / 100) * colW));
      ctx.fillStyle = item.party.color || '#18181B';
      if (!isHighest) {
        ctx.globalAlpha = 0.65;
      }
      ctx.fillRect(colX, barY, barFillW, barH);
      ctx.globalAlpha = 1;

      rowY += rowStep;
    });
  };

  drawScoreColumn('NEJVĚTŠÍ SHODA', topScores, leftColX, true);
  drawScoreColumn('NEJMENŠÍ SHODA', bottomScores, rightColX, false);

  // 5. Minimalistická patička
  const footerLineY = 958;
  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, footerLineY);
  ctx.lineTo(W - padX, footerLineY);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = `600 22px ${FONT_MONO}`;
  ctx.fillStyle = '#18181B';
  ctx.fillText(SITE_DOMAIN, padX, 1018);

  ctx.textAlign = 'right';
  ctx.font = `500 20px ${FONT_MONO}`;
  ctx.fillStyle = '#A1A1AA';
  ctx.fillText('1920 · 1946 · 1990', W - padX, 1018);

  return canvas;
}

export async function generateBallotCardBlob(options: BallotCardOptions): Promise<Blob> {
  const canvas = await generateBallotCardCanvas(options);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error('Nepodařilo se převést kartu výsledku na obrázek PNG.'));
      }
    }, 'image/png');
  });
}

export async function generateBallotCardDataUrl(options: BallotCardOptions): Promise<string> {
  const canvas = await generateBallotCardCanvas(options);
  return canvas.toDataURL('image/png');
}

export async function downloadBallotCard(options: BallotCardOptions): Promise<void> {
  const blob = await generateBallotCardBlob(options);
  const url = URL.createObjectURL(blob);
  const topSlug = options.scores[0]?.party.shortName
    ? `-${slugifyParty(options.scores[0].party.shortName)}`
    : '';
  const a = document.createElement('a');
  a.href = url;
  a.download = `historicka-kalkulacka-${options.year}${topSlug}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function copyBallotCardImage(
  options: BallotCardOptions
): Promise<{ success: boolean }> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.clipboard ||
    typeof navigator.clipboard.write !== 'function' ||
    typeof ClipboardItem === 'undefined'
  ) {
    return { success: false };
  }

  try {
    const blob = await generateBallotCardBlob(options);
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return { success: true };
  } catch {
    return { success: false };
  }
}

export async function shareBallotCard(
  options: BallotCardOptions
): Promise<{ method: 'share' | 'download'; success: boolean }> {
  const top = options.scores[0];
  const topSlug = top?.party.shortName ? `-${slugifyParty(top.party.shortName)}` : '';
  const fileName = `historicka-kalkulacka-${options.year}${topSlug}.png`;
  const shareTitle = `Volby ${options.year} – Historická volební kalkulačka`;
  const shareText = top
    ? `V roce ${options.year} bych volil/a ${top.party.shortName} (${top.matchPercentage} %). https://${SITE_DOMAIN}`
    : `Historická volební kalkulačka – https://${SITE_DOMAIN}`;

  try {
    const blob = await generateBallotCardBlob(options);
    const file = new File([blob], fileName, { type: 'image/png' });

    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: shareTitle,
        text: shareText,
        files: [file]
      });
      return { method: 'share', success: true };
    }
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') {
      return { method: 'share', success: false };
    }
    console.warn('Web Share API nebylo k dispozici, spouštím stažení PNG:', err);
  }

  await downloadBallotCard(options);
  return { method: 'download', success: true };
}
