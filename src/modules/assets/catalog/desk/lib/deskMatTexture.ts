import { createCanvasTexture } from "@/shared/three";

/**
 * Artwork for the desk mat: an original anime-style high-seas sunset — banded sun,
 * outlined clouds, a three-masted galleon under full sail, gulls and curling waves.
 * Bold outlines and flat cel shading, like a still from an adventure anime.
 */
export function createDeskMatTexture() {
  const W = 2048;
  const H = 1024;
  return createCanvasTexture(W, H, (ctx) => {
    const horizon = H * 0.56;
    const ink = "#1a1030";

    // Sky
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, "#2b1650");
    sky.addColorStop(0.45, "#a23b6d");
    sky.addColorStop(0.8, "#f08a4b");
    sky.addColorStop(1, "#ffd27a");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, horizon);

    // Banded sun on the horizon
    const sun = { x: W * 0.62, y: horizon - 30, r: 230 };
    ctx.save();
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, sun.r, 0, Math.PI * 2);
    ctx.clip();
    const sunFill = ctx.createLinearGradient(0, sun.y - sun.r, 0, sun.y + sun.r);
    sunFill.addColorStop(0, "#fff3b0");
    sunFill.addColorStop(1, "#ff8f3d");
    ctx.fillStyle = sunFill;
    ctx.fillRect(sun.x - sun.r, sun.y - sun.r, sun.r * 2, sun.r * 2);
    ctx.fillStyle = "#e7655a";
    for (let i = 0; i < 6; i++) ctx.fillRect(sun.x - sun.r, sun.y + 20 + i * 34, sun.r * 2, 6 + i * 3);
    ctx.restore();

    // Clouds: puffy, outlined, with a lit underside
    const cloud = (x: number, y: number, s: number) => {
      const puffs = [[0, 0, 1], [0.9, -0.35, 1.2], [1.9, -0.1, 1], [2.7, 0.15, 0.75], [-0.8, 0.2, 0.7]];
      ctx.lineWidth = 7;
      ctx.strokeStyle = ink;
      for (const pass of ["stroke", "fill"] as const) {
        for (const [dx, dy, r] of puffs) {
          ctx.beginPath();
          ctx.arc(x + dx * 60 * s, y + dy * 60 * s, 60 * s * r, 0, Math.PI * 2);
          if (pass === "stroke") ctx.stroke();
          else {
            ctx.fillStyle = "#f6c6d8";
            ctx.fill();
          }
        }
      }
      ctx.fillStyle = "#ffe0a6";
      ctx.fillRect(x - 90 * s, y + 25 * s, 300 * s, 22 * s);
    };
    cloud(260, 190, 1.1);
    cloud(1500, 130, 0.9);
    cloud(980, 300, 0.6);
    cloud(1830, 330, 0.7);

    // Sea
    const sea = ctx.createLinearGradient(0, horizon, 0, H);
    sea.addColorStop(0, "#f2a35e");
    sea.addColorStop(0.08, "#2c6f9c");
    sea.addColorStop(1, "#0b2547");
    ctx.fillStyle = sea;
    ctx.fillRect(0, horizon, W, H - horizon);
    // Sun glitter on the water
    ctx.fillStyle = "rgba(255, 220, 140, 0.8)";
    for (let i = 0; i < 26; i++) {
      const w = 260 - i * 8;
      ctx.fillRect(sun.x - w / 2 + Math.sin(i * 2.3) * 40, horizon + 8 + i * 12, w, 4);
    }

    // Gulls
    ctx.strokeStyle = ink;
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    for (const [x, y, s] of [[820, 170, 1], [900, 220, 0.8], [760, 250, 0.7], [1240, 260, 0.6]]) {
      ctx.beginPath();
      ctx.moveTo(x - 30 * s, y - 8 * s);
      ctx.quadraticCurveTo(x - 12 * s, y - 22 * s, x, y);
      ctx.quadraticCurveTo(x + 12 * s, y - 22 * s, x + 30 * s, y - 8 * s);
      ctx.stroke();
    }

    // Galleon under full sail, heading right
    ctx.save();
    ctx.translate(560, horizon + 70);
    ctx.lineWidth = 8;
    ctx.lineJoin = "round";
    ctx.strokeStyle = ink;
    // Hull
    ctx.beginPath();
    ctx.moveTo(-260, -40);
    ctx.lineTo(250, -40);
    ctx.lineTo(320, -95);
    ctx.lineTo(290, -10);
    ctx.quadraticCurveTo(200, 60, 0, 62);
    ctx.quadraticCurveTo(-200, 60, -240, 10);
    ctx.lineTo(-300, -90);
    ctx.closePath();
    ctx.fillStyle = "#7a3a22";
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#e9b04a";
    ctx.fillRect(-250, -22, 520, 10); // gold trim
    ctx.fillStyle = ink;
    for (let i = 0; i < 6; i++) ctx.fillRect(-170 + i * 70, 0, 26, 18); // gun ports
    // Masts and sails
    const mast = (x: number, h: number, w: number) => {
      ctx.fillStyle = "#4b2616";
      ctx.fillRect(x - 7, -40 - h, 14, h);
      ctx.strokeRect(x - 7, -40 - h, 14, h);
      for (const [y0, sw, sh] of [[h * 0.92, w * 0.75, h * 0.26], [h * 0.62, w, h * 0.32]]) {
        const top = -40 - y0;
        ctx.beginPath();
        ctx.moveTo(x - sw / 2, top);
        ctx.lineTo(x + sw / 2, top);
        ctx.quadraticCurveTo(x + sw / 2 + 30, top + sh / 2, x + sw / 2, top + sh);
        ctx.lineTo(x - sw / 2, top + sh);
        ctx.quadraticCurveTo(x - sw / 2 + 30, top + sh / 2, x - sw / 2, top);
        ctx.fillStyle = "#fbf1dc";
        ctx.fill();
        ctx.stroke();
      }
    };
    mast(-150, 300, 170);
    mast(20, 380, 210);
    mast(180, 290, 160);
    // Pennant on the main mast
    ctx.beginPath();
    ctx.moveTo(27, -420);
    ctx.lineTo(120, -400);
    ctx.lineTo(27, -385);
    ctx.closePath();
    ctx.fillStyle = "#d8323c";
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Curling foreground waves with foam tips
    const wave = (baseY: number, amp: number, len: number, color: string, phase: number) => {
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 8) ctx.lineTo(x, baseY + Math.sin(x / len + phase) * amp);
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 7;
      ctx.strokeStyle = ink;
      ctx.stroke();
      // Foam curls on each crest
      ctx.fillStyle = "#e9f6ff";
      for (let k = 0; k < 40; k++) {
        const x = ((Math.PI / 2 - phase + k * Math.PI * 2) * len) % (W + 200);
        if (x < 0 || x > W) continue;
        const y = baseY - amp;
        ctx.beginPath();
        ctx.arc(x, y + 6, amp * 0.55, Math.PI, Math.PI * 2.1);
        ctx.arc(x + amp * 0.3, y + 10, amp * 0.25, Math.PI * 2.1, Math.PI, true);
        ctx.fill();
        ctx.stroke();
      }
    };
    wave(horizon + 210, 26, 90, "#1d5d8c", 0.4);
    wave(horizon + 300, 34, 120, "#164a77", 2.1);
    wave(horizon + 390, 40, 150, "#0f355e", 4.0);
  });
}
