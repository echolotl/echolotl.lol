export type Point = { x: number; y: number };
export type Rect = Point & { width: number; height: number };
export type RenderContext =
  | CanvasRenderingContext2D
  | OffscreenCanvasRenderingContext2D;

export type AnimationFrame = Rect & {
  frame: Rect;
  name?: string;
  sourceSize?: { width: number; height: number };
};

export type Animation = {
  name: string;
  frames: number[];
  frameRate: number;
  looped: boolean;
};

export class Camera {
  position: Point;
  zoom: number;
  rotation: number;

  constructor(position: Point = { x: 0, y: 0 }) {
    this.position = position;
    this.zoom = 1;
    this.rotation = 0;
  }
}

export class AnimationController {
  private animations = new Map<string, Animation>();
  private timer = 0;
  private index = 0;
  curAnim: Animation | null = null;
  finished = false;
  paused = false;

  constructor(private sprite: Sprite) {}

  add(name: string, frames: number[], frameRate = 30, looped = true): void {
    if (!name.trim() || !frames.length) throw new Error("Animation requires a name and frames");
    if (!Number.isFinite(frameRate) || frameRate <= 0) throw new RangeError("Frame rate must be greater than 0");
    if (frames.some((index) => !Number.isInteger(index) || index < 0 || index >= this.sprite.frames.length)) {
      throw new RangeError(`Animation "${name}" contains an invalid frame index`);
    }
    this.animations.set(name, { name, frames: [...frames], frameRate, looped });
  }

  addByPrefix(name: string, prefix: string, frameRate = 30, looped = true): void {
    const indices = this.sprite.frames
      .map((frame, index) => ({ name: frame.name, index }))
      .filter((frame) => frame.name?.startsWith(prefix))
      .sort((a, b) => a.name!.localeCompare(b.name!, undefined, { numeric: true }))
      .map((frame) => frame.index);
    this.add(name, indices, frameRate, looped);
  }

  play(name: string, force = false): void {
    const animation = this.animations.get(name);
    if (!animation) throw new Error(`Unknown animation: ${name}`);
    if (this.curAnim === animation && !force) return;
    this.curAnim = animation;
    this.index = 0;
    this.timer = 0;
    this.finished = false;
    this.paused = false;
    this.sprite.frameIndex = animation.frames[0]!;
  }

  stop(): void {
    this.paused = true;
  }

  reset(): void {
    this.animations.clear();
    this.curAnim = null;
    this.index = 0;
    this.timer = 0;
    this.finished = false;
    this.paused = false;
  }

  update(dt: number): void {
    const animation = this.curAnim;
    if (!animation || this.paused || this.finished || dt === 0) return;
    this.timer += dt;
    const duration = 1 / animation.frameRate;
    const elapsed = Math.floor(this.timer / duration);
    if (!elapsed) return;
    this.timer %= duration;
    const next = this.index + elapsed;
    if (animation.looped) {
      this.index = next % animation.frames.length;
    } else if (next >= animation.frames.length) {
      this.index = animation.frames.length - 1;
      this.finished = true;
      this.timer = 0;
    } else {
      this.index = next;
    }
    this.sprite.frameIndex = animation.frames[this.index]!;
  }
}

export class Sprite {
  x: number;
  y: number;
  angle = 0;
  scale: Point = { x: 1, y: 1 };
  scrollFactor: Point = { x: 1, y: 1 };
  offset: Point = { x: 0, y: 0 };
  origin: Point = { x: 0, y: 0 };
  alpha = 1;
  flipX = false;
  flipY = false;
  visible = true;
  active = true;
  antialiasing = false;
  width = 0;
  height = 0;
  graphic: HTMLImageElement | OffscreenCanvas | null = null;
  frames: AnimationFrame[] = [];
  frameIndex = 0;
  readonly animation = new AnimationController(this);

  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }

  get frameWidth(): number {
    const frame = this.frames[this.frameIndex];
    return frame?.sourceSize?.width ?? frame?.width ?? 0;
  }

  get frameHeight(): number {
    const frame = this.frames[this.frameIndex];
    return frame?.sourceSize?.height ?? frame?.height ?? 0;
  }

  async loadGraphic(src: string, animated = false, frameWidth = 0, frameHeight = 0): Promise<this> {
    const image = await loadImage(src);
    const width = animated ? frameWidth || image.naturalWidth : image.naturalWidth;
    const height = animated ? frameHeight || width : image.naturalHeight;
    if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0 || width > image.naturalWidth || height > image.naturalHeight) {
      throw new RangeError("Invalid sprite frame dimensions");
    }
    const frames: AnimationFrame[] = [];
    for (let y = 0; y + height <= image.naturalHeight; y += height) {
      for (let x = 0; x + width <= image.naturalWidth; x += width) {
        frames.push({ x: 0, y: 0, width, height, frame: { x, y, width, height } });
      }
    }
    this.setGraphic(image, frames);
    return this;
  }

  setGraphic(graphic: HTMLImageElement | OffscreenCanvas, frames: AnimationFrame[]): void {
    if (!isDrawable(graphic) || !frames.length) throw new Error("A drawable graphic and frames are required");
    this.graphic = graphic;
    this.frames = frames;
    this.frameIndex = 0;
    this.animation.reset();
    this.width = this.frameWidth;
    this.height = this.frameHeight;
    this.centerOrigin();
  }

  centerOrigin(): void {
    this.origin.x = this.frameWidth / 2;
    this.origin.y = this.frameHeight / 2;
  }

  getDrawBounds(): Rect | null {
    const frame = this.frames[this.frameIndex];
    if (!this.visible || !this.graphic || !isDrawable(this.graphic) || !frame) return null;
    return {
      x: this.flipX ? this.frameWidth - frame.x - frame.width : frame.x,
      y: this.flipY ? this.frameHeight - frame.y - frame.height : frame.y,
      width: frame.width,
      height: frame.height,
    };
  }

  draw(ctx: RenderContext): void {
    const frame = this.frames[this.frameIndex];
    if (!this.getDrawBounds() || !this.graphic || !frame) return;
    ctx.save();
    try {
      ctx.translate(this.x - this.offset.x + this.origin.x, this.y - this.offset.y + this.origin.y);
      ctx.rotate(this.angle * Math.PI / 180);
      ctx.scale(this.scale.x, this.scale.y);
      ctx.translate(-this.origin.x, -this.origin.y);
      ctx.globalAlpha *= Math.max(0, Math.min(1, this.alpha));
      ctx.imageSmoothingEnabled = this.antialiasing;
      if (this.flipX || this.flipY) {
        ctx.translate(this.flipX ? this.frameWidth : 0, this.flipY ? this.frameHeight : 0);
        ctx.scale(this.flipX ? -1 : 1, this.flipY ? -1 : 1);
      }
      const source = frame.frame;
      ctx.drawImage(this.graphic, source.x, source.y, source.width, source.height, frame.x, frame.y, frame.width, frame.height);
    } finally {
      ctx.restore();
    }
  }

  update(dt: number): void {
    if (!Number.isFinite(dt) || dt < 0) throw new RangeError("Delta time must be a non-negative finite number");
    if (this.active) this.animation.update(dt);
  }
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    image.src = src;
  });
  return image;
}

export class Scene {
  sprites: Sprite[];
  camera: Camera;

  constructor(camera: Camera = new Camera()) {
    this.sprites = [];
    this.camera = camera;
  }

  add<T extends Sprite>(sprite: T): T {
    if (!this.sprites.includes(sprite)) {
      this.sprites.push(sprite);
    }
    return sprite;
  }

  remove(sprite: Sprite): boolean {
    const index = this.sprites.indexOf(sprite);
    if (index === -1) return false;
    this.sprites.splice(index, 1);
    return true;
  }

  draw(
    ctx: RenderContext,
    viewportWidth = ctx.canvas.width,
    viewportHeight = ctx.canvas.height,
  ): void {
    ctx.save();
    try {
      ctx.translate(viewportWidth / 2, viewportHeight / 2);
      ctx.rotate(-this.camera.rotation);
      ctx.scale(this.camera.zoom, this.camera.zoom);
      ctx.translate(-this.camera.position.x, -this.camera.position.y);

      for (const sprite of this.sprites) {
        if (
          !isSpriteVisible(
            sprite,
            this.camera,
            viewportWidth,
            viewportHeight,
          )
        ) {
          continue;
        }
        ctx.save();
        try {
          ctx.translate(
            this.camera.position.x * (1 - sprite.scrollFactor.x),
            this.camera.position.y * (1 - sprite.scrollFactor.y),
          );
          sprite.draw(ctx);
        } finally {
          ctx.restore();
        }
      }
    } finally {
      ctx.restore();
    }
  }

  update(dt: number): void {
    for (const sprite of this.sprites) {
      sprite.update(dt);
    }
  }
}

export class WeatherScene extends Scene {
  private _cycle: number;

  /** Progress through the day, from 0 (midnight) to 1 (the next midnight). */
  get cycle(): number {
    return this._cycle;
  }

  set cycle(value: number) {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new RangeError("Weather cycle must be between 0 and 1");
    }
    this._cycle = value;
  }

  constructor(camera: Camera = new Camera()) {
    super(camera);
    this._cycle = 0;
  }
}

function isDrawable(graphic: HTMLImageElement | OffscreenCanvas): boolean {
  if ("complete" in graphic) {
    return (
      graphic.complete && graphic.naturalWidth > 0 && graphic.naturalHeight > 0
    );
  }
  return graphic.width > 0 && graphic.height > 0;
}

function isSpriteVisible(
  sprite: Sprite,
  camera: Camera,
  canvasWidth: number,
  canvasHeight: number,
): boolean {
  const bounds = sprite.getDrawBounds();
  if (!bounds || camera.zoom === 0) return false;

  const spriteCos = Math.cos(sprite.angle * Math.PI / 180);
  const spriteSin = Math.sin(sprite.angle * Math.PI / 180);
  const cameraCos = Math.cos(camera.rotation);
  const cameraSin = Math.sin(camera.rotation);
  const corners = [
    { x: bounds.x, y: bounds.y },
    { x: bounds.x + bounds.width, y: bounds.y },
    { x: bounds.x + bounds.width, y: bounds.y + bounds.height },
    { x: bounds.x, y: bounds.y + bounds.height },
  ].map(({ x, y }) => {
    const scaledX = (x - sprite.origin.x) * sprite.scale.x;
    const scaledY = (y - sprite.origin.y) * sprite.scale.y;
    const worldX =
      sprite.x - sprite.offset.x + sprite.origin.x +
      scaledX * spriteCos -
      scaledY * spriteSin -
      camera.position.x * sprite.scrollFactor.x;
    const worldY =
      sprite.y - sprite.offset.y + sprite.origin.y +
      scaledX * spriteSin +
      scaledY * spriteCos -
      camera.position.y * sprite.scrollFactor.y;
    return {
      x:
        canvasWidth / 2 +
        camera.zoom * (worldX * cameraCos + worldY * cameraSin),
      y:
        canvasHeight / 2 +
        camera.zoom * (-worldX * cameraSin + worldY * cameraCos),
    };
  });

  const axes = [
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: corners[1]!.y - corners[0]!.y, y: corners[0]!.x - corners[1]!.x },
    { x: corners[3]!.y - corners[0]!.y, y: corners[0]!.x - corners[3]!.x },
  ];

  return axes.every(({ x, y }) => {
    if (x === 0 && y === 0) return true;
    const spriteProjection = corners.map(
      (corner) => corner.x * x + corner.y * y,
    );
    const minSprite = Math.min(...spriteProjection);
    const maxSprite = Math.max(...spriteProjection);
    const viewportProjection = [
      0,
      canvasWidth * x,
      canvasHeight * y,
      canvasWidth * x + canvasHeight * y,
    ];
    const minViewport = Math.min(...viewportProjection);
    const maxViewport = Math.max(...viewportProjection);
    return minSprite <= maxViewport && maxSprite >= minViewport;
  });
}
