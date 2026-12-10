import type { RGBColor } from "@echolotl/utils/color";
import type { RenderContext } from "../..";

export type SkyGradientKeyframe = {
  time: number;
  top: RGBColor;
  horizon: RGBColor;
};

export const DEFAULT_SKY_KEYFRAMES: readonly SkyGradientKeyframe[] = [
  { time: 0, top: { r: 20, g: 20, b: 35 }, horizon: { r: 52, g: 53, b: 78 } },
  {
    time: 0.22,
    top: { r: 117, g: 158, b: 210 },
    horizon: { r: 242, g: 154, b: 114 },
  },
  {
    time: 0.5,
    top: { r: 58, g: 180, b: 255 },
    horizon: { r: 182, g: 239, b: 255 },
  },
  {
    time: 0.78,
    top: { r: 118, g: 153, b: 185 },
    horizon: { r: 255, g: 163, b: 92 },
  },
  {
    time: 0.85,
    top: { r: 20, g: 20, b: 35 },
    horizon: { r: 52, g: 53, b: 78 },
  },
];

export const OVERCAST_SKY_KEYFRAMES: readonly SkyGradientKeyframe[] = [
  {
    time: 0,
    top: { r: 50, g: 50, b: 50 },
    horizon: { r: 100, g: 100, b: 100 },
  },
  {
    time: 0.5,
    top: { r: 70, g: 70, b: 70 },
    horizon: { r: 120, g: 120, b: 120 },
  },
  {
    time: 1,
    top: { r: 50, g: 50, b: 50 },
    horizon: { r: 100, g: 100, b: 100 },
  },
];

export class SkyGradient {
  time: number = 0;
  constructor(
    private keyframes: readonly SkyGradientKeyframe[] = DEFAULT_SKY_KEYFRAMES,
  ) {}

  draw(ctx: RenderContext) {
    const width = ctx.canvas.width;
    const height = ctx.canvas.height;
    const { top, horizon } = this.getColorStops(this.time);
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, `rgb(${top.r}, ${top.g}, ${top.b})`);
    gradient.addColorStop(1, `rgb(${horizon.r}, ${horizon.g}, ${horizon.b})`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }

  private getColorStops(time: number): { top: RGBColor; horizon: RGBColor } {
    const keyframes = this.keyframes;
    let prev = keyframes[0]!;
    let next = keyframes[keyframes.length - 1]!;
    for (let i = 0; i < keyframes.length - 1; i++) {
      if (time >= keyframes[i]!.time && time <= keyframes[i + 1]!.time) {
        prev = keyframes[i]!;
        next = keyframes[i + 1]!;
        break;
      }
    }
    const t = (time - prev.time) / (next.time - prev.time);
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const top: RGBColor = {
      r: lerp(prev.top.r, next.top.r, t),
      g: lerp(prev.top.g, next.top.g, t),
      b: lerp(prev.top.b, next.top.b, t),
    };
    const horizon: RGBColor = {
      r: lerp(prev.horizon.r, next.horizon.r, t),
      g: lerp(prev.horizon.g, next.horizon.g, t),
      b: lerp(prev.horizon.b, next.horizon.b, t),
    };
    return { top, horizon };
  }
}
