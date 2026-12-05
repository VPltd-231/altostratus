/**
 * Renders the pricing-calculator estimate to a PNG entirely in the browser
 * (Canvas 2D, no dependencies). Nothing is sent to a server.
 *
 * Loaded on demand from PricingCalculator's download handler, so it never
 * ships in the initial bundle.
 */
import { cloudProviders, type ProviderId } from '@/data/cloudProviders';
import { USAGE_FIELDS, type PricingEstimate, type Usage } from '@/data/pricing';

const W = 1200;
const H = 860;
const SCALE = 2; // sharp on retina screens and in slide decks
const PAD = 56;
const FONT = '"Inter Variable", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const SOURCE_LABEL = 'Source: RunRate.Host';

const BRAND_COLOR = Object.fromEntries(cloudProviders.map((p) => [p.id, p.brandColor])) as Record<ProviderId, string>;

/** Same formatting as the on-page slider readout. */
const formatUsage = (value: number, unit: string) => `${value.toLocaleString('en-US')}${unit}`;
const formatPrice = (n: number) =>
  `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Reads an HSL design token ("210 100% 52%") from index.css so the image follows the site palette. */
const readToken = (name: string, fallback: string) => {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return (value || fallback).split(/\s+/).join(', ');
};
const hsl = (c: string, alpha = 1) => `hsla(${c}, ${alpha})`;

const roundRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

const fitText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number) => {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxWidth) t = t.slice(0, -1);
  return `${t}…`;
};

export const renderEstimate = async (
  website: string,
  usage: Usage,
  estimates: PricingEstimate[],
): Promise<HTMLCanvasElement> => {
  // Inter is self-hosted but may not have been used at these weights yet.
  await Promise.all(
    ['500', '600', '700', '800'].map((w) => document.fonts?.load(`${w} 20px ${FONT}`)),
  ).catch(() => undefined);

  const c = {
    bg: readToken('--background', '210 40% 98%'),
    fg: readToken('--foreground', '220 20% 10%'),
    card: readToken('--card', '0 0% 100%'),
    muted: readToken('--muted-foreground', '215 15% 45%'),
    border: readToken('--border', '210 25% 88%'),
    secondary: readToken('--secondary', '210 30% 94%'),
    primary: readToken('--primary', '210 100% 52%'),
  };

  const canvas = document.createElement('canvas');
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not supported in this browser');
  ctx.scale(SCALE, SCALE);

  // Background with a soft brand glow
  ctx.fillStyle = hsl(c.bg);
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W - 140, 40, 0, W - 140, 40, 560);
  glow.addColorStop(0, hsl(c.primary, 0.12));
  glow.addColorStop(1, hsl(c.primary, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Header: wordmark, date, title
  ctx.font = `800 22px ${FONT}`;
  ctx.fillStyle = hsl(c.primary);
  ctx.fillText('RunRate', PAD, 64);
  ctx.fillStyle = hsl(c.fg);
  ctx.fillText('Host', PAD + ctx.measureText('RunRate').width, 64);

  ctx.font = `500 16px ${FONT}`;
  ctx.fillStyle = hsl(c.muted);
  ctx.textAlign = 'right';
  ctx.fillText(new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }), W - PAD, 64);
  ctx.textAlign = 'left';

  ctx.font = `800 36px ${FONT}`;
  ctx.fillStyle = hsl(c.fg);
  ctx.fillText('Monthly cloud cost estimate', PAD, 114);

  // Highlighted customer website
  const siteY = 140;
  const siteH = 92;
  roundRect(ctx, PAD, siteY, W - PAD * 2, siteH, 16);
  ctx.fillStyle = hsl(c.primary, 0.08);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = hsl(c.primary, 0.45);
  ctx.stroke();
  ctx.save();
  roundRect(ctx, PAD, siteY, W - PAD * 2, siteH, 16);
  ctx.clip();
  ctx.fillStyle = hsl(c.primary);
  ctx.fillRect(PAD, siteY, 8, siteH);
  ctx.restore();

  ctx.font = `600 13px ${FONT}`;
  ctx.fillStyle = hsl(c.muted);
  ctx.fillText('PREPARED FOR', PAD + 32, siteY + 34);
  ctx.font = `800 32px ${FONT}`;
  ctx.fillStyle = hsl(c.primary);
  ctx.fillText(fitText(ctx, website, W - PAD * 2 - 64), PAD + 32, siteY + 72);

  // Two columns: usage inputs | provider prices (same split as the page)
  const colY = 260;
  const colH = 450;
  const leftW = 430;
  const rightX = PAD + leftW + 32;
  const rightW = W - PAD - rightX;

  const card = (x: number, w: number, title: string) => {
    roundRect(ctx, x, colY, w, colH, 20);
    ctx.fillStyle = hsl(c.card);
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = hsl(c.border);
    ctx.stroke();
    ctx.font = `700 19px ${FONT}`;
    ctx.fillStyle = hsl(c.fg);
    ctx.fillText(title, x + 28, colY + 42);
  };

  card(PAD, leftW, 'Your usage');
  USAGE_FIELDS.forEach((field, i) => {
    const y = colY + 66 + i * 61;
    if (i > 0) {
      ctx.fillStyle = hsl(c.border, 0.8);
      ctx.fillRect(PAD + 28, y, leftW - 56, 1);
    }
    ctx.font = `500 16px ${FONT}`;
    ctx.fillStyle = hsl(c.muted);
    ctx.fillText(field.label, PAD + 28, y + 38);
    ctx.font = `700 18px ${FONT}`;
    ctx.fillStyle = hsl(c.fg);
    ctx.textAlign = 'right';
    ctx.fillText(formatUsage(usage[field.id], field.unit), PAD + leftW - 28, y + 38);
    ctx.textAlign = 'left';
  });

  card(rightX, rightW, 'Estimated monthly costs');
  const lowest = estimates[0]?.monthly;
  estimates.forEach((est, i) => {
    const best = est.monthly === lowest;
    const x = rightX + 20;
    const y = colY + 66 + i * 74;
    const w = rightW - 40;
    roundRect(ctx, x, y, w, 64, 12);
    ctx.fillStyle = best ? hsl(c.primary, 0.1) : hsl(c.secondary, 0.6);
    ctx.fill();
    ctx.lineWidth = best ? 2 : 1;
    ctx.strokeStyle = best ? hsl(c.primary, 0.5) : hsl(c.border, 0.6);
    ctx.stroke();

    // Provider swatch in its brand colour (stands in for the logo tile on the page)
    roundRect(ctx, x + 16, y + 16, 32, 32, 8);
    ctx.fillStyle = BRAND_COLOR[est.id];
    ctx.fill();

    ctx.font = `700 18px ${FONT}`;
    ctx.fillStyle = hsl(c.fg);
    ctx.fillText(est.provider, x + 62, est.savings ? y + 29 : y + 39);
    if (est.savings) {
      ctx.font = `500 13px ${FONT}`;
      ctx.fillStyle = hsl(c.muted);
      ctx.fillText(fitText(ctx, est.savings, 230), x + 62, y + 49);
    }

    const price = formatPrice(est.monthly);
    ctx.font = `800 22px ${FONT}`;
    ctx.fillStyle = best ? hsl(c.primary) : hsl(c.fg);
    ctx.textAlign = 'right';
    ctx.fillText(price, x + w - 20, y + 40);
    ctx.textAlign = 'left';

    if (best) {
      const priceW = ctx.measureText(price).width;
      ctx.font = `600 12px ${FONT}`;
      const label = 'Lowest estimate';
      const pillW = ctx.measureText(label).width + 20;
      const pillX = x + w - 20 - priceW - 14 - pillW;
      roundRect(ctx, pillX, y + 20, pillW, 24, 12);
      ctx.fillStyle = hsl(c.primary, 0.18);
      ctx.fill();
      ctx.fillStyle = hsl(c.primary);
      ctx.fillText(label, pillX + 10, y + 37);
    }
  });

  ctx.font = `500 13px ${FONT}`;
  ctx.fillStyle = hsl(c.muted);
  ctx.fillText(
    'Estimates are illustrative, based on simplified list prices. Actual costs vary by region, instance type and usage patterns.',
    PAD,
    colY + colH + 34,
  );

  // Source banner
  const bannerH = 64;
  const banner = ctx.createLinearGradient(0, 0, W, 0);
  banner.addColorStop(0, hsl(c.primary));
  banner.addColorStop(1, 'hsla(210, 100%, 70%, 1)'); // matches .gradient-text
  ctx.fillStyle = banner;
  ctx.fillRect(0, H - bannerH, W, bannerH);
  ctx.font = `700 20px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(SOURCE_LABEL, W / 2, H - bannerH / 2 + 7);
  ctx.textAlign = 'left';

  return canvas;
};

export const downloadEstimate = async (website: string, usage: Usage, estimates: PricingEstimate[]) => {
  const canvas = await renderEstimate(website, usage, estimates);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Could not create the image');

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `runrate-estimate-${website}-${new Date().toISOString().slice(0, 10)}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Give Safari a moment to start the download before releasing the blob.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
