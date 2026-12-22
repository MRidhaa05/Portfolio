import { createCanvasTexture } from "@/shared/three";

/** An original "game title screen" for the wall TV: dusk mountains, a road and a HUD. */
export function createTvTexture() {
  const w = 1024;
  const h = 576;
  return createCanvasTexture(w, h, (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#1b1440");
    sky.addColorStop(0.55, "#a2456e");
    sky.addColorStop(1, "#f2a35e");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    // Sun
    ctx.fillStyle = "#ffd38a";
    ctx.beginPath();
    ctx.arc(w * 0.68, h * 0.5, 70, 0, Math.PI * 2);
    ctx.fill();
    // Mountain layers
    const ridge = (base: number, amp: number, color: string, seed: number) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 16) {
        const y = base - Math.abs(Math.sin(x * 0.006 + seed) * amp) - Math.sin(x * 0.021 + seed * 2) * amp * 0.25;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.fill();
    };
    ridge(h * 0.62, 90, "#5b2a5e", 1);
    ridge(h * 0.72, 70, "#331b45", 3);
    ridge(h * 0.82, 40, "#1b1030", 5);
    // Road
    ctx.fillStyle = "#120a1f";
    ctx.beginPath();
    ctx.moveTo(w * 0.47, h * 0.78);
    ctx.lineTo(w * 0.53, h * 0.78);
    ctx.lineTo(w * 0.8, h);
    ctx.lineTo(w * 0.2, h);
    ctx.fill();
    ctx.strokeStyle = "#ffcf6e";
    ctx.lineWidth = 4;
    ctx.setLineDash([22, 18]);
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h * 0.79);
    ctx.lineTo(w * 0.5, h);
    ctx.stroke();
    ctx.setLineDash([]);
    // Title + menu
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 64px system-ui, sans-serif";
    ctx.fillText("NIGHT RUN", 64, 120);
    ctx.font = "500 26px system-ui, sans-serif";
    ["▶ Continue", "New game", "Settings"].forEach((t, i) => {
      ctx.globalAlpha = i === 0 ? 1 : 0.7;
      ctx.fillText(t, 70, 190 + i * 42);
    });
    ctx.globalAlpha = 1;
  });
}
