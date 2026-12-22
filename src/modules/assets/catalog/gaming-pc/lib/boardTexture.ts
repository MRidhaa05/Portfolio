import { createCanvasTexture } from "@/shared/three";

/** Board size (metres) and the texture's pixels per metre. */
export const BOARD = { width: 0.244, height: 0.305 } as const;
const W = 1024;
const H = 1280;
/** Board coordinates (metres from the centre, x right, y up) → canvas pixels. */
const px = (x: number) => ((x + BOARD.width / 2) / BOARD.width) * W;
const py = (y: number) => ((BOARD.height / 2 - y) / BOARD.height) * H;

/** Small deterministic random numbers, so the board looks the same every time. */
function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/**
 * Matte black ATX motherboard PCB: dense copper traces with 45° bends, vias, pads,
 * mounting holes, the audio isolation line and white silkscreen labels for each
 * part (no logos). Laid out to match the 3D parts in Motherboard.tsx.
 */
export function createBoardTexture() {
  return createCanvasTexture(W, H, (ctx) => {
    const rand = rng(7);
    ctx.fillStyle = "#121316";
    ctx.fillRect(0, 0, W, H);
    // Subtle solder-mask sheen variation
    const sheen = ctx.createLinearGradient(0, 0, W, H);
    sheen.addColorStop(0, "rgba(255,255,255,0.025)");
    sheen.addColorStop(1, "rgba(0,0,0,0.05)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, W, H);

    // Copper traces under the solder mask: runs with 45° doglegs, ending in vias.
    for (let i = 0; i < 520; i++) {
      let x = rand() * W;
      let y = rand() * H;
      ctx.strokeStyle = `rgba(${150 + rand() * 40}, ${120 + rand() * 30}, 90, ${0.07 + rand() * 0.08})`;
      ctx.lineWidth = rand() < 0.15 ? 3 : 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let seg = 0; seg < 3; seg++) {
        const len = 20 + rand() * 120;
        const dir = Math.floor(rand() * 8) * (Math.PI / 4);
        x += Math.cos(dir) * len;
        y += Math.sin(dir) * len;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = "rgba(190,170,120,0.35)";
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    // Bus traces: parallel lanes from the socket to the memory and the PCIe slot.
    ctx.strokeStyle = "rgba(170,140,95,0.12)";
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 26; i++) {
      ctx.beginPath();
      ctx.moveTo(px(0.005), py(0.06 - i * 0.0012));
      ctx.lineTo(px(-0.02), py(0.06 - i * 0.0012));
      ctx.lineTo(px(-0.035), py(0.075 - i * 0.0012));
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px(0.03 + i * 0.0011), py(0.05));
      ctx.lineTo(px(0.03 + i * 0.0011), py(-0.035));
      ctx.stroke();
    }

    // Mounting holes (plated rings)
    for (const [x, y] of [[-0.112, 0.142], [0.04, 0.142], [0.112, 0.142], [-0.112, 0.0], [0.04, 0.0], [0.112, 0.0], [-0.112, -0.142], [0.04, -0.142], [0.112, -0.142]]) {
      ctx.fillStyle = "#a9a28f";
      ctx.beginPath();
      ctx.arc(px(x), py(y), 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#050506";
      ctx.beginPath();
      ctx.arc(px(x), py(y), 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Audio section, separated by an isolation line
    ctx.strokeStyle = "rgba(230,230,235,0.5)";
    ctx.setLineDash([10, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px(0.07), py(-0.152));
    ctx.lineTo(px(0.07), py(-0.095));
    ctx.lineTo(px(0.122), py(-0.095));
    ctx.stroke();
    ctx.setLineDash([]);

    // SMD pads and small chips scattered around the socket and slots
    for (let i = 0; i < 260; i++) {
      const x = rand() * W;
      const y = rand() * H;
      ctx.fillStyle = rand() < 0.5 ? "rgba(200,190,160,0.45)" : "rgba(40,40,46,0.9)";
      ctx.fillRect(x, y, 4 + rand() * 6, 3 + rand() * 4);
    }

    // Silkscreen outlines and labels
    ctx.strokeStyle = "rgba(235,235,240,0.55)";
    ctx.fillStyle = "rgba(235,235,240,0.7)";
    ctx.lineWidth = 2;
    ctx.font = "600 15px ui-monospace, monospace";
    const box = (x0: number, y0: number, x1: number, y1: number, label?: string, lx?: number, ly?: number) => {
      ctx.strokeRect(px(x0), py(y1), px(x1) - px(x0), py(y0) - py(y1));
      if (label) ctx.fillText(label, px(lx ?? x0), py(ly ?? y0 - 0.005));
    };
    box(0.008, 0.06, 0.052, 0.104, "AM5_CPU1", 0.01, 0.054);
    box(-0.07, -0.004, -0.036, 0.134, "DIMM_A1 A2 B1 B2", -0.075, -0.01);
    box(-0.118, 0.035, -0.108, 0.085, "ATX_PWR", -0.118, 0.03);
    box(-0.108, 0.135, -0.085, 0.15, "EATX12V", -0.108, 0.13);
    box(-0.06, -0.034, 0.065, -0.012, "M2_1  (PCIe 4.0 x4)", -0.055, -0.038);
    box(-0.085, -0.055, 0.115, -0.045, "PCIEX16_1", -0.08, -0.06);
    box(-0.04, -0.09, 0.115, -0.083, "PCIEX1_1", -0.035, -0.095);
    box(-0.085, -0.128, 0.115, -0.12, "PCIEX4_1", -0.08, -0.133);
    box(-0.11, -0.12, -0.06, -0.075, "CHIPSET", -0.108, -0.125);
    box(-0.121, -0.15, -0.112, -0.1, undefined);
    ctx.fillText("SATA6G_1-4", px(-0.105), py(-0.146));
    ctx.fillText("CPU_FAN", px(-0.03), py(0.148));
    ctx.fillText("CHA_FAN1", px(-0.115), py(0.1));
    ctx.fillText("F_PANEL", px(-0.03), py(-0.147));
    ctx.fillText("USB3_F", px(-0.11), py(-0.068));
    ctx.fillText("HD_AUDIO", px(0.075), py(-0.147));
    ctx.fillText("BIOS", px(0.0), py(-0.112));
    ctx.fillText("CLR_CMOS", px(0.05), py(-0.112));
    ctx.font = "700 22px system-ui, sans-serif";
    ctx.fillText("B650", px(0.075), py(-0.075));
    ctx.font = "500 13px ui-monospace, monospace";
    ctx.fillText("REV 1.02", px(0.075), py(-0.085));
  });
}
