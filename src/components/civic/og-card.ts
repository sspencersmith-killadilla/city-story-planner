
const sizes = { x: [1200, 675], facebook: [1200, 630], instagram: [1080, 1080], nextdoor: [1200, 630] } as const;
export type SocialNet = keyof typeof sizes;

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/); const out: string[] = []; let line = "";
  for (const w of words) { const t = line ? `${line} ${w}` : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
  if (line) out.push(line);
  return out;
}

export async function downloadOgCard(net: SocialNet, title: string, dept: string, image: string, city: { cityName: string; colors: { primary: string } }) {
  const [w, h] = sizes[net];
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = city.colors.primary; ctx.fillRect(0, 0, w, h);
  if (image) {
    const img = new Image(); img.src = image;
    await img.decode().catch(() => undefined);
    if (img.naturalWidth) { const s = Math.max(w / img.naturalWidth, h / img.naturalHeight); ctx.globalAlpha = 0.35; ctx.drawImage(img, (w - img.naturalWidth * s) / 2, (h - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s); ctx.globalAlpha = 1; }
  }
  ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(0, h * 0.45, w, h * 0.55);
  ctx.fillStyle = "#fff"; ctx.font = `600 ${Math.round(w / 40)}px Inter, sans-serif`;
  ctx.fillText(`${city.cityName.toUpperCase()} · ${dept.toUpperCase()}`, 60, h * 0.55);
  ctx.font = `800 ${Math.round(w / 18)}px "Plus Jakarta Sans", sans-serif`;
  wrap(ctx, title, w - 120).slice(0, 3).forEach((l, i) => ctx.fillText(l, 60, h * 0.55 + (i + 1.4) * (w / 16)));
  const a = document.createElement("a"); a.download = `${net}-card.png`; a.href = c.toDataURL("image/png"); a.click();
}
