import * as THREE from "three";
import { createRandom } from "@/shared/lib";
import { createCanvasTexture } from "@/shared/three";

/** Picture size (pixels), 16:9, and where things sit in it (fractions, from the top left). */
const W = 2048;
const H = 1152;
const HORIZON = 0.6;
/** The road: half its width at the horizon and at the bottom edge, as fractions of the width. */
const ROAD = { far: 0.006, near: 0.46 } as const;
const FONT = "'Segoe UI', 'Helvetica Neue', system-ui, sans-serif";

type Ctx = CanvasRenderingContext2D;

function gradient(ctx: Ctx, y0: number, y1: number, stops: [number, string][]) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

function sky(ctx: Ctx, random: () => number) {
  const horizon = H * HORIZON;
  ctx.fillStyle = gradient(ctx, 0, horizon, [[0, "#090a24"], [0.3, "#1f1450"], [0.58, "#6a2470"], [0.8, "#d44d6c"], [1, "#ffb066"]]);
  ctx.fillRect(0, 0, W, horizon + 2);
  for (let i = 0; i < 420; i++) {
    const y = random() ** 1.6 * horizon * 0.62;
    ctx.globalAlpha = (0.25 + random() * 0.75) * (1 - y / (horizon * 0.66));
    ctx.fillStyle = random() > 0.8 ? "#ffd9c0" : "#ffffff";
    ctx.beginPath();
    ctx.arc(random() * W, y, 0.6 + random() ** 4 * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The sun, with its glow, sinking behind bands of haze.
  const x = W * 0.62;
  const y = horizon - 150;
  const glow = ctx.createRadialGradient(x, y, 60, x, y, 700);
  glow.addColorStop(0, "rgba(255,190,120,0.75)");
  glow.addColorStop(0.35, "rgba(255,110,110,0.28)");
  glow.addColorStop(1, "rgba(255,90,140,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, horizon);
  ctx.save();
  ctx.beginPath();
  // Whole at the top, cut into thinner and thinner slices towards the bottom.
  ctx.rect(x - 200, y - 200, 400, 190);
  for (let i = 0, top = y - 10; i < 8; i++) {
    const slice = 32 - i * 3;
    ctx.rect(x - 200, top + 3 + i * 1.4, 400, slice - 4);
    top += slice;
  }
  ctx.clip();
  ctx.fillStyle = gradient(ctx, y - 175, y + 175, [[0, "#fff0b0"], [0.45, "#ffb35c"], [1, "#ff4f86"]]);
  ctx.beginPath();
  ctx.arc(x, y, 175, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Long thin clouds, lit from below.
  for (let i = 0; i < 26; i++) {
    const cy = horizon * (0.42 + random() * 0.42);
    const cx = random() * W;
    const length = 160 + random() * 420;
    ctx.globalAlpha = 0.1 + random() * 0.2;
    ctx.fillStyle = random() > 0.5 ? "#ff9a86" : "#4b1d5e";
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.ellipse(cx + (random() - 0.5) * length * 0.6, cy + (random() - 0.5) * 14, length * (0.3 + random() * 0.3), 3 + random() * 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

/** A mountain range, by halving the line again and again and nudging the middles. */
function ridge(ctx: Ctx, random: () => number, base: number, height: number, top: string, bottom: string, rim: string) {
  let points = [0.4, 0.9, 0.35, 0.75, 0.3, 0.6, 0.95, 0.45].map((v) => v * (0.75 + random() * 0.4));
  for (let step = 0, rough = 0.16; step < 6; step++, rough *= 0.52) {
    points = points.flatMap((v, i) => (i + 1 < points.length ? [v, (v + points[i + 1]) / 2 + (random() - 0.5) * rough * 2] : [v]));
  }
  const line = () => points.forEach((v, i) => ctx.lineTo((i / (points.length - 1)) * W, base - v * height));
  ctx.beginPath();
  ctx.moveTo(0, base + 4);
  line();
  ctx.lineTo(W, base + 4);
  ctx.fillStyle = gradient(ctx, base - height, base, [[0, top], [1, bottom]]);
  ctx.fill();
  ctx.beginPath();
  line();
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function city(ctx: Ctx, random: () => number) {
  const base = H * HORIZON + 2;
  for (const layer of [0, 1]) {
    for (let x = -20; x < W; ) {
      const width = 26 + random() * 52;
      const middle = Math.abs((x + width / 2) / W - 0.5) * 2; // low in the middle, where the road goes
      const height = (18 + random() * 120 * (layer ? 0.8 : 1.25)) * (0.18 + middle * 1.1);
      ctx.fillStyle = layer ? "#120a26" : "#3a1a4d";
      ctx.fillRect(x, base - height, width, height);
      if (layer) {
        if (random() > 0.7) ctx.fillRect(x + width / 2 - 1.5, base - height - 26, 3, 26);
        for (let wy = base - height + 7; wy < base - 8; wy += 10)
          for (let wx = x + 5; wx < x + width - 6; wx += 9) {
            if (random() > 0.42) continue;
            ctx.fillStyle = random() > 0.75 ? "#7fe7ff" : random() > 0.4 ? "#ffd58a" : "#ff8fb0";
            ctx.globalAlpha = 0.45 + random() * 0.55;
            ctx.fillRect(wx, wy, 4, 5);
          }
        ctx.globalAlpha = 1;
      }
      x += width + (layer ? random() * 26 : 2);
    }
  }
}

function ground(ctx: Ctx, random: () => number) {
  const top = H * HORIZON;
  ctx.fillStyle = gradient(ctx, top, H, [[0, "#5a2358"], [0.12, "#2a1140"], [1, "#0a0618"]]);
  ctx.fillRect(0, top, W, H - top);
  // Water on both sides: glints of the sky, longer and wider apart the closer they are.
  for (let i = 0; i < 900; i++) {
    const near = random() ** 2;
    const y = top + 4 + near * (H - top);
    const x = random() * W;
    const sun = Math.max(0, 1 - Math.abs(x / W - 0.62) * 3.2);
    ctx.globalAlpha = (0.1 + 0.55 * sun) * (1 - near * 0.75);
    ctx.fillStyle = sun > 0.3 ? "#ffb07a" : "#c0508c";
    ctx.fillRect(x, y, 10 + near * 130 * random(), 1 + near * 3);
  }
  ctx.globalAlpha = 1;
}

function palm(ctx: Ctx, random: () => number, x: number, y: number, size: number, lean: number) {
  const tx = x + lean * size;
  const ty = y - size;
  ctx.strokeStyle = ctx.fillStyle = "#07040f";
  ctx.lineCap = "round";
  for (let i = 0; i < 24; i++) {
    const t = i / 24;
    const at = (s: number) => [x + lean * size * s * s, y - size * s] as const;
    ctx.lineWidth = size * (0.045 - 0.022 * t);
    ctx.beginPath();
    ctx.moveTo(...at(t));
    ctx.lineTo(...at(t + 1 / 24));
    ctx.stroke();
  }
  for (let f = 0; f < 11; f++) {
    const angle = -Math.PI * (0.02 + (f / 10) * 0.96) + (random() - 0.5) * 0.15;
    const reach = size * (0.36 + random() * 0.1);
    let px = tx;
    let py = ty;
    for (let s = 1; s <= 22; s++) {
      const t = s / 22;
      const nx = tx + Math.cos(angle) * reach * t;
      const ny = ty + Math.sin(angle) * reach * t * 0.75 + reach * 0.62 * t * t;
      ctx.lineWidth = size * 0.01;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(nx, ny);
      ctx.stroke();
      // Leaflets hanging off the frond
      const leaf = size * 0.1 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1));
      ctx.lineWidth = size * 0.007;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(nx, ny);
        ctx.lineTo(nx + Math.cos(angle) * leaf * 0.5 + side * leaf * 0.25, ny + leaf * (side > 0 ? 0.9 : 0.55));
        ctx.stroke();
      }
      px = nx;
      py = ny;
    }
  }
}

/** The road is cut out: the screen's shader draws it there, moving. */
function road(ctx: Ctx) {
  const top = H * HORIZON;
  const trapezoid = (grow: number) => {
    ctx.beginPath();
    ctx.moveTo(W * (0.5 - ROAD.far * grow), top);
    ctx.lineTo(W * (0.5 + ROAD.far * grow), top);
    ctx.lineTo(W * (0.5 + ROAD.near * grow), H);
    ctx.lineTo(W * (0.5 - ROAD.near * grow), H);
    ctx.closePath();
  };
  trapezoid(1.08);
  ctx.fillStyle = "#140a24";
  ctx.fill();
  ctx.globalCompositeOperation = "destination-out";
  trapezoid(1);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";
}

/** A low sports car from behind. (x, y) = the middle of where it meets the road; `w` = its width. */
function car(ctx: Ctx, x: number, y: number, w: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w / 400, w / 400);
  const shadow = ctx.createRadialGradient(0, 0, 40, 0, 0, 250);
  shadow.addColorStop(0, "rgba(0,0,0,0.9)");
  shadow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save();
  ctx.scale(1, 0.14);
  ctx.fillStyle = shadow;
  ctx.fillRect(-260, -260, 520, 520);
  ctx.restore();
  const shape = (points: [number, number, number, number, number, number][], start: [number, number]) => {
    ctx.beginPath();
    ctx.moveTo(...start);
    for (const p of points) ctx.bezierCurveTo(...p);
    ctx.closePath();
  };
  // Tyres
  ctx.fillStyle = "#050507";
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.roundRect(s * 158 - 34, -66, 68, 70, 12);
    ctx.fill();
  }
  // Body
  shape([[-196, -90, -190, -128, -160, -136], [-130, -142, 130, -142, 160, -136], [190, -128, 196, -90, 192, -48], [190, -24, 176, -20, 150, -20], [80, -16, -80, -16, -150, -20], [-176, -20, -190, -24, -192, -48]], [-192, -48]);
  ctx.fillStyle = gradient(ctx, -142, -18, [[0, "#ff5f8d"], [0.12, "#8d2157"], [0.5, "#3a0f33"], [1, "#12060f"]]);
  ctx.fill();
  // Cabin and rear window
  shape([[-118, -180, -92, -206, -66, -209], [-30, -213, 30, -213, 66, -209], [92, -206, 118, -180, 140, -137], [70, -146, -70, -146, -140, -137]], [-140, -137]);
  ctx.fillStyle = gradient(ctx, -212, -137, [[0, "#ff8f9a"], [0.12, "#5b1a45"], [1, "#260b24"]]);
  ctx.fill();
  shape([[-96, -178, -80, -196, -60, -199], [-30, -202, 30, -202, 60, -199], [80, -196, 96, -178, 112, -146], [60, -151, -60, -151, -112, -146]], [-112, -146]);
  ctx.fillStyle = gradient(ctx, -202, -146, [[0, "#ffb07a"], [0.35, "#7a2d62"], [1, "#160a20"]]);
  ctx.fill();
  // Spoiler
  ctx.fillStyle = "#1a0818";
  ctx.beginPath();
  ctx.roundRect(-172, -156, 344, 11, 5);
  ctx.fill();
  ctx.fillRect(-120, -148, 12, 14);
  ctx.fillRect(108, -148, 12, 14);
  ctx.fillStyle = "#ff86a5";
  ctx.fillRect(-168, -156, 336, 2);
  // Tail-light bar, glowing
  ctx.shadowColor = "#ff2540";
  ctx.shadowBlur = 46;
  ctx.fillStyle = "#ff3550";
  for (let k = 0; k < 2; k++) {
    ctx.beginPath();
    ctx.roundRect(-174, -112, 348, 13, 6);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ffd5d5";
  ctx.beginPath();
  ctx.roundRect(-168, -108, 336, 4, 2);
  ctx.fill();
  // Plate, diffuser and exhausts
  ctx.fillStyle = "#e9e6f2";
  ctx.beginPath();
  ctx.roundRect(-46, -84, 92, 26, 4);
  ctx.fill();
  ctx.fillStyle = "#23123a";
  ctx.font = `800 20px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText("N1GHT", 0, -64);
  ctx.textAlign = "left";
  ctx.fillStyle = "#070309";
  ctx.beginPath();
  ctx.roundRect(-128, -46, 256, 28, 8);
  ctx.fill();
  for (const s of [-104, -78, 78, 104]) {
    ctx.fillStyle = "#8d8796";
    ctx.beginPath();
    ctx.arc(s, -32, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0a0508";
    ctx.beginPath();
    ctx.arc(s, -32, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function menu(ctx: Ctx) {
  // Darker behind the words, so they stay easy to read.
  const shade = ctx.createLinearGradient(0, 0, W * 0.46, 0);
  shade.addColorStop(0, "rgba(6,4,22,0.72)");
  shade.addColorStop(1, "rgba(6,4,22,0)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W * 0.46, H * HORIZON);

  ctx.save();
  ctx.transform(1, 0, -0.16, 1, 0, 0);
  ctx.font = `900 168px ${FONT}`;
  ctx.shadowColor = "#ff3f8e";
  ctx.shadowBlur = 44;
  ctx.fillStyle = gradient(ctx, 110, 250, [[0, "#ffffff"], [0.5, "#ffe0d0"], [1, "#ff7fa8"]]);
  ctx.fillText("NIGHT RUN", 142, 240);
  ctx.restore();
  ctx.fillStyle = "#ffb9a4";
  ctx.font = `600 34px ${FONT}`;
  ctx.fillText("C O A S T   H I G H W A Y", 112, 306);

  ["Continue", "New game", "Garage", "Settings"].forEach((item, i) => {
    const y = 372 + i * 68;
    if (i === 0) {
      const bar = ctx.createLinearGradient(104, 0, 500, 0);
      bar.addColorStop(0, "#ff3f7f");
      bar.addColorStop(1, "rgba(255,63,127,0.08)");
      ctx.fillStyle = bar;
      ctx.beginPath();
      ctx.roundRect(104, y, 420, 58, 8);
      ctx.fill();
    }
    ctx.fillStyle = i ? "rgba(255,255,255,0.78)" : "#ffffff";
    ctx.font = `${i ? 500 : 700} 40px ${FONT}`;
    ctx.fillText(item, 130, y + 43);
  });

  // Controller buttons, bottom right
  ctx.lineWidth = 4;
  ctx.font = `600 30px ${FONT}`;
  const y = H - 62;
  const button = (x: number, label: string, draw: () => void) => {
    ctx.fillStyle = "rgba(8,6,20,0.75)";
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    draw();
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(label, x + 38, y + 11);
  };
  button(W - 400, "Select", () => {
    ctx.moveTo(W - 409, y - 9);
    ctx.lineTo(W - 391, y + 9);
    ctx.moveTo(W - 391, y - 9);
    ctx.lineTo(W - 409, y + 9);
  });
  button(W - 200, "Back", () => ctx.arc(W - 200, y, 10, 0, Math.PI * 2));
}

/** The still parts of the game's title screen; see-through where the road goes. */
export function createTvTexture() {
  const random = createRandom(11);
  return createCanvasTexture(W, H, (ctx) => {
    const horizon = H * HORIZON;
    sky(ctx, random);
    ridge(ctx, random, horizon, 230, "#7a2f6c", "#d0607a", "rgba(255,190,160,0.35)");
    ridge(ctx, random, horizon, 130, "#43205c", "#8a3a6c", "rgba(255,150,150,0.3)");
    city(ctx, random);
    ground(ctx, random);
    road(ctx);
    palm(ctx, random, W * 0.955, H * 0.99, 640, -0.12);
    palm(ctx, random, W * 0.86, H * 0.8, 300, 0.1);
    palm(ctx, random, W * 0.045, H * 1.02, 430, 0.12);
    car(ctx, W * 0.5, H * 0.95, 460);
    menu(ctx);
  });
}

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/* The road rushing towards you, under the still picture. Edges are softened by how much
   road one pixel covers, so the lines don't flicker from across the room. */
const fragmentShader = /* glsl */ `
  uniform sampler2D uPicture;
  uniform float uTravel;
  varying vec2 vUv;
  float band(float x, float half_, float soft) { return 1.0 - smoothstep(half_ - soft, half_ + soft, abs(x)); }
  void main() {
    vec4 still = texture2D(uPicture, vUv);
    float down = clamp((1.0 - vUv.y - ${HORIZON.toFixed(2)}) / ${(1 - HORIZON).toFixed(2)}, 0.0, 1.0);
    float half_ = mix(${ROAD.far}, ${ROAD.near}, down);
    float x = (vUv.x - 0.5) / half_;            // -1 to 1 across the road
    float along = 1.0 / (down + 0.045);         // distance ahead
    float soft = max(fwidth(x), 0.004);
    float phase = along * 1.6 + uTravel;
    float blur = clamp(fwidth(phase) * 1.2, 0.02, 0.5);
    float wave = abs(fract(phase) - 0.5);
    float dash = mix(smoothstep(0.25 - blur, 0.25 + blur, wave), 0.5, smoothstep(0.3, 0.5, blur));

    vec3 color = mix(vec3(0.20, 0.055, 0.11), vec3(0.012, 0.008, 0.022), smoothstep(0.0, 0.45, down));
    color *= 0.9 + 0.2 * dash;                                                       // joins in the tarmac
    color += vec3(0.55, 0.16, 0.12) * exp(-abs(x - 0.35) * 4.0) * (1.0 - down) * 0.5; // the sun on it
    color += vec3(0.9, 0.02, 0.05) * exp(-dot(vec2(x * 2.2, (down - 0.93) * 6.0), vec2(x * 2.2, (down - 0.93) * 6.0))) * 0.35; // tail lights
    float lines = band(x + 0.34, 0.014, soft) * dash + band(x - 0.34, 0.014, soft) * dash;
    color = mix(color, vec3(1.0, 0.72, 0.42), clamp(lines, 0.0, 1.0) * 0.9);
    float edge = band(abs(x) - 0.94, 0.016, soft);
    color = mix(color, vec3(0.1, 0.75, 1.0), edge * (0.55 + 0.45 * dash));

    gl_FragColor = vec4(mix(color, still.rgb, still.a) * 0.92, 1.0);
    #include <colorspace_fragment>
  }
`;

/** The TV's picture: the title screen with its road moving. Raise `uTravel` to drive on. */
export function createTvMaterial(picture: THREE.Texture) {
  return new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    toneMapped: false,
    uniforms: { uPicture: { value: picture }, uTravel: { value: 0 } },
  });
}

/** Soft light on the wall behind the TV, in the picture's own colours. */
export function createBacklightTexture() {
  return createCanvasTexture(256, 160, (ctx) => {
    const across = ctx.createLinearGradient(20, 0, 236, 0);
    across.addColorStop(0, "#7a35ff");
    across.addColorStop(0.5, "#ff3f8e");
    across.addColorStop(1, "#ff8a3c");
    ctx.filter = "blur(17px)";
    ctx.fillStyle = across;
    ctx.fillRect(42, 38, 172, 84);
  });
}
