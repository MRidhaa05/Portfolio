import { createCanvasTexture } from "@/shared/three";

/**
 * Stands in for the picture of the page (public/screens) if that is missing: laid out like the top of the real
 * portfolio page (same colours: warm off-white page, dark text, skill pills, project
 * cards).
 */
export function createScreenTexture(name: string, role: string) {
  const w = 1280;
  const h = 557; // the shape of the screen, measured along its curve
  return createCanvasTexture(w, h, (ctx) => {
    ctx.fillStyle = "#f6f4f0";
    ctx.fillRect(0, 0, w, h);
    const left = 270;
    const font = "Geist, system-ui, sans-serif";

    // Nav: name on the left, "back to my room" on the right.
    ctx.fillStyle = "#171717";
    ctx.font = `600 17px ${font}`;
    ctx.fillText(name, left, 72);
    ctx.fillStyle = "#6b6660";
    ctx.font = `400 17px ${font}`;
    ctx.textAlign = "right";
    ctx.fillText("← Back to my room", w - left, 72);
    ctx.textAlign = "left";

    // Header: role, headline, intro lines.
    ctx.fillStyle = "#78716c";
    ctx.font = `500 17px ${font}`;
    ctx.fillText(role, left, 196);
    ctx.fillStyle = "#171717";
    ctx.fillRect(left, 222, 560, 34);
    ctx.fillStyle = "#cfc8bf";
    [700, 660, 420].forEach((len, i) => ctx.fillRect(left, 292 + i * 30, len, 12));

    // Skill pills.
    let x = left;
    [92, 70, 84, 78, 88, 104].forEach((pill) => {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#e4ded6";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x, 410, pill, 30, 15);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#57534e";
      ctx.fillRect(x + 16, 423, pill - 32, 5);
      x += pill + 9;
    });

    // Projects heading and the first row of cards.
    ctx.fillStyle = "#78716c";
    ctx.font = `600 12px ${font}`;
    ctx.fillText("P R O J E C T S", left, 520);
    for (let i = 0; i < 2; i++) {
      const cx = left + i * 378;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#e4ded6";
      ctx.beginPath();
      ctx.roundRect(cx, 546, 362, 150, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#262626";
      ctx.fillRect(cx + 22, 574, 150, 14);
      ctx.fillStyle = "#d6d0c8";
      ctx.fillRect(cx + 22, 604, 300, 9);
      ctx.fillRect(cx + 22, 624, 250, 9);
    }
  });
}
