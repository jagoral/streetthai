import { blurFragment, coverVertex, laneFragment, smallFragment } from "./street-shaders.ts";
import type { Glow } from "./street-glow.ts";
import { streetLamps, streetLights, type StreetLight } from "./street-lights.ts";
import {
  streetPlaces,
  type StreetPart,
  type StreetPartName,
  type StreetPlace,
  type StreetPlaceName,
} from "./street-places.ts";

/** Everything the lane shows on one frame. */
export interface StreetFrame {
  readonly glows: ReadonlyMap<StreetLight, Glow>;
  /** 0 before the food is there, 1 after it. */
  readonly served: number;
  /** 1 once the cat has the egg. */
  readonly stolen: number;
  /** The middle of what is seen, 0 to 1 of the picture, and how much larger than the window it is. */
  readonly look: StreetLook;
  readonly cat: StreetCat;
  /** Steam over the wok and the plate, 0 to 1. */
  readonly steam: readonly [wok: number, plate: number];
  /** How high the fire burns, 0 to 1. */
  readonly fire: number;
  /** How far down the words hang, 0 to 1 of the window. The lane is dark behind them. */
  readonly words: number;
  /** The ball in CSS px from the top left. */
  readonly ball: BallPlace;
  readonly seconds: number;
}

export interface StreetCat {
  /** How much its eyes shine in the dark, 0 to 1. */
  readonly shine: number;
  /** How far its eyelids are down, 0 to 1. */
  readonly lid: number;
  /** How far it tilts its head, in radians. */
  readonly tilt: number;
}

export interface StreetLook {
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
}

export interface BallPlace {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

export interface StreetRenderer {
  readonly name: StreetPlaceName;
  readonly place: StreetPlace;
  /** Loads the pictures of these lights. Asking again for one costs nothing. */
  load(lights: readonly StreetLight[]): Promise<void>;
  /** Loads the pictures of a part. */
  loadPart(part: StreetPartName, lights: readonly StreetLight[]): Promise<void>;
  draw(frame: StreetFrame): void;
  resize(): void;
  /** Where a point of the picture is in the window, in CSS px. */
  toWindow(point: readonly [number, number], look: StreetLook): readonly [number, number];
  /** Frees the memory of the graphics chip. */
  end(): void;
}

export class StreetPictureError extends Error {
  constructor(what: string, options?: ErrorOptions) {
    super(`The lane could not be drawn: ${what}.`, options);
    this.name = "StreetPictureError";
  }
}

/** Draws the lane on `canvas`. Throws a `StreetPictureError` where the browser has no WebGL 2. */
export function createStreetRenderer(
  canvas: HTMLCanvasElement,
  name: StreetPlaceName,
): StreetRenderer {
  const place = streetPlaces[name];
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    powerPreference: "high-performance",
  });
  if (gl === null) throw new StreetPictureError("this browser has no WebGL 2");
  const count = streetLights.length;
  const small = programOf(gl, smallFragment(count));
  const blur = programOf(gl, blurFragment);
  const full = programOf(gl, laneFragment(count));
  const whole = layersOf(gl, place.size, count);
  const wholeHue = pictureOf(gl);
  const parts: Readonly<Record<StreetPartName, Part>> = {
    close: { file: "c", hue: pictureOf(gl), layerOf: place.parts.close.lights },
    served: { file: "b", hue: pictureOf(gl), layerOf: place.parts.served.lights },
    stolen: { file: "e", hue: pictureOf(gl), layerOf: place.parts.stolen.lights },
  };
  const closeLayer = layersIn(place.parts.close);
  const servedLayer = layersIn(place.parts.served);
  const targets = [targetOf(gl), targetOf(gl), targetOf(gl), targetOf(gl)] as const;
  const loads = new Map<string, Promise<void>>();
  const listening = new AbortController();
  const light = new Float32Array(count * 4);
  const pool = new Float32Array(count * 4);
  const shape = place.size[0] / place.size[1];
  let size: readonly [number, number] = [1, 1];
  let smallSize: readonly [number, number] = [1, 1];
  let scale = 1;

  const once = (file: string, use: (picture: ImageBitmap) => void) => {
    const loading =
      loads.get(file) ??
      pictureFile(`/street/${name}-${file}.webp`, listening.signal).then((picture) => {
        if (!listening.signal.aborted) use(picture);
        picture.close();
      });
    loads.set(file, loading);
    loading.catch(() => loads.delete(file));
    return loading;
  };

  /** The part of the picture in the window: its middle, and its width and height. */
  const viewOf = ({ x, y, zoom }: StreetLook): readonly [number, number, number, number] => {
    const windowShape = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    const width = Math.min(1, windowShape / shape) / zoom;
    const height = Math.min(1, shape / windowShape) / zoom;
    return [within(x, width), within(y, height), width, height];
  };

  const setLane = (program: Program, frame: StreetFrame, view: readonly number[]) => {
    gl.useProgram(program.program);
    const at = program.at;
    bind(gl, 0, gl.TEXTURE_2D_ARRAY, whole);
    gl.uniform1i(at("whole"), 0);
    bind(gl, 1, gl.TEXTURE_2D, wholeHue);
    gl.uniform1i(at("wholeHue"), 1);
    for (const [index, id] of partNames.entries()) {
      const { hue, layers } = parts[id];
      bind(gl, 2 + index * 2, gl.TEXTURE_2D_ARRAY, layers ?? whole);
      gl.uniform1i(at(id), 2 + index * 2);
      bind(gl, 3 + index * 2, gl.TEXTURE_2D, hue);
      gl.uniform1i(at(`${id}Hue`), 3 + index * 2);
      gl.uniform4fv(
        at(`${id}At`),
        isWhole(parts[id]) || id !== "close" ? place.parts[id].at : nowhere,
      );
    }
    gl.uniform1iv(at("closeLayer"), closeLayer);
    gl.uniform1iv(at("servedLayer"), servedLayer);
    gl.uniform4fv(at("view"), view);
    gl.uniform4fv(at("light"), light);
    gl.uniform4fv(at("pool"), pool);
    gl.uniform3f(at("wok"), place.wok[0], place.wok[1], 0.13);
    gl.uniform2f(
      at("state"),
      isWhole(parts.served) ? frame.served : 0,
      isWhole(parts.stolen) ? frame.stolen : 0,
    );
    const eyes = place.eyes[frame.stolen > 0.5 ? "thief" : frame.served > 0.5 ? "stool" : "floor"];
    const [[leftX, leftY], [rightX, rightY]] = eyes;
    gl.uniform4f(
      at("head"),
      (leftX + rightX) / 2,
      (leftY + rightY) / 2,
      place.eye * 7,
      frame.cat.tilt,
    );
    gl.uniform4fv(
      at("eyes"),
      eyes.flatMap(([x, y]) => [x, y, place.eye, frame.cat.shine]),
    );
    gl.uniform1f(at("lid"), frame.cat.lid);
    gl.uniform1f(at("shape"), shape);
    gl.uniform1f(at("words"), frame.words);
    gl.uniform1f(at("fire"), frame.fire);
    gl.uniform1f(at("time"), frame.seconds % 600);
  };

  return {
    name,
    place,
    async load(lights) {
      const pictures = lights.map((id) => {
        const layer = streetLights.indexOf(id);
        return once(`a-${String(layer).padStart(2, "0")}`, (picture) => {
          putLayer(gl, whole, layer, picture);
        });
      });
      const hue = once("a-hue", (picture) => putPicture(gl, wholeHue, picture));
      await Promise.all([hue, ...pictures]);
    },
    async loadPart(which, lights) {
      const part = parts[which];
      const pictures = lights.flatMap((id) => {
        const index = streetLights.indexOf(id);
        const layer = part.layerOf.indexOf(index);
        if (layer < 0) return [];
        return once(`${part.file}-${String(index).padStart(2, "0")}`, (picture) => {
          part.layers ??= layersOf(gl, [picture.width, picture.height], part.layerOf.length);
          putLayer(gl, part.layers, layer, picture);
        });
      });
      const hue = once(`${part.file}-hue`, (picture) => putPicture(gl, part.hue, picture));
      await Promise.all([hue, ...pictures]);
      part.isLoaded = true;
    },
    resize() {
      scale = Math.min(devicePixelRatio, canvas.clientWidth < 700 ? 2 : 1.5);
      size = [
        Math.max(1, Math.round(canvas.clientWidth * scale)),
        Math.max(1, Math.round(canvas.clientHeight * scale)),
      ];
      [canvas.width, canvas.height] = size;
      const smaller = Math.max(1, Math.max(...size) / 220);
      smallSize = [Math.ceil(size[0] / smaller), Math.ceil(size[1] / smaller)];
      for (const { texture } of targets) {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, ...smallSize, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      }
    },
    draw(frame) {
      const view = viewOf(frame.look);
      for (const [index, id] of streetLights.entries()) {
        const glow = frame.glows.get(id);
        const [x, y] = place.at[index] ?? [0.5, 0.5];
        const [r, g, b] = glow?.colour ?? [0, 0, 0];
        const level = (glow?.level ?? 0) * (glow?.power ?? 1);
        light.set([r * level, g * level, b * level, glow?.pool ?? 0], index * 4);
        pool.set([x, y + (glow?.lift ?? 0), streetLamps[id].reach, 0], index * 4);
      }
      const [first, second, third, fourth] = targets;
      setLane(small, frame, view);
      gl.uniform2f(small.at("size"), ...smallSize);
      drawTo(gl, first.frame, smallSize);
      gl.useProgram(blur.program);
      gl.uniform2f(blur.at("size"), ...smallSize);
      gl.uniform1i(blur.at("from"), 0);
      const passes = [
        [first, second, 0.55, 0],
        [second, third, 0, 0.55],
        [third, second, 2.4, 0],
        [second, fourth, 0, 2.4],
      ] as const;
      for (const [from, to, x, y] of passes) {
        bind(gl, 0, gl.TEXTURE_2D, from.texture);
        gl.uniform2f(blur.at("along"), x, y);
        drawTo(gl, to.frame, smallSize);
      }
      setLane(full, frame, view);
      bind(gl, 8, gl.TEXTURE_2D, third.texture);
      bind(gl, 9, gl.TEXTURE_2D, fourth.texture);
      gl.uniform1i(full.at("near"), 8);
      gl.uniform1i(full.at("far"), 9);
      gl.uniform2f(full.at("size"), ...size);
      const { wok, plate } = place;
      gl.uniform4fv(full.at("steam"), [
        ...wok,
        0.24,
        frame.steam[0],
        ...plate,
        0.13,
        frame.steam[1],
      ]);
      const { ball } = frame;
      gl.uniform3f(full.at("ball"), ball.x * scale, ball.y * scale, ball.radius * scale);
      drawTo(gl, null, size);
    },
    toWindow([x, y], look) {
      const [middleX, middleY, width, height] = viewOf(look);
      return [
        ((x - middleX) / width + 0.5) * canvas.clientWidth,
        ((y - middleY) / height + 0.5) * canvas.clientHeight,
      ];
    },
    end() {
      listening.abort();
      const pictures = Object.values(parts).flatMap(({ hue, layers }) => [hue, layers ?? null]);
      for (const texture of [whole, wholeHue, ...pictures]) gl.deleteTexture(texture);
      for (const { texture, frame } of targets) {
        gl.deleteTexture(texture);
        gl.deleteFramebuffer(frame);
      }
      for (const { program } of [small, blur, full]) gl.deleteProgram(program);
    },
  };
}

/** The middle of a view of `length` that stays inside the picture. */
function within(middle: number, length: number): number {
  return Math.min(1 - length / 2, Math.max(length / 2, middle));
}

/** A part of the picture with pictures of its own. */
interface Part {
  /** The letter in the names of its files. */
  readonly file: string;
  readonly hue: WebGLTexture;
  /** Which light each of its layers shows. */
  readonly layerOf: readonly number[];
  layers?: WebGLTexture;
  isLoaded?: boolean;
}

const partNames = ["close", "served", "stolen"] as const satisfies readonly StreetPartName[];

/** For each light, its layer in a part, or -1. */
function layersIn({ lights }: StreetPart): Int32Array {
  return new Int32Array(streetLights.map((_, index) => lights.indexOf(index)));
}

/** A box outside of the picture. */
const nowhere = [-2, -2, -1, -1] as const;

function isWhole({ isLoaded = false }: Part): boolean {
  return isLoaded;
}

interface Program {
  readonly program: WebGLProgram;
  readonly at: (name: string) => WebGLUniformLocation | null;
}

interface Target {
  readonly texture: WebGLTexture;
  readonly frame: WebGLFramebuffer;
}

function programOf(gl: WebGL2RenderingContext, fragment: string): Program {
  const program = gl.createProgram();
  const stages = [
    [gl.VERTEX_SHADER, coverVertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const;
  for (const [type, source] of stages) {
    const shader = gl.createShader(type);
    if (shader === null) throw new StreetPictureError("the browser took the picture away");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS) !== true && !gl.isContextLost()) {
    const [, shader] = gl.getAttachedShaders(program) ?? [];
    throw new StreetPictureError(
      (shader && gl.getShaderInfoLog(shader)) || (gl.getProgramInfoLog(program) ?? "no reason"),
    );
  }
  const known = new Map<string, WebGLUniformLocation | null>();
  return {
    program,
    at(name) {
      const found = known.get(name) ?? gl.getUniformLocation(program, name);
      known.set(name, found);
      return found;
    },
  };
}

function smooth(gl: WebGL2RenderingContext, kind: GLenum): void {
  for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
    gl.texParameteri(kind, filter, gl.LINEAR);
  for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(kind, wrap, gl.CLAMP_TO_EDGE);
}

/** One byte for each point and light: the light is stored grey, and all lights share one picture of hues. */
function layersOf(
  gl: WebGL2RenderingContext,
  [width, height]: readonly [number, number],
  count: number,
): WebGLTexture {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.R8, width, height, count);
  smooth(gl, gl.TEXTURE_2D_ARRAY);
  return texture;
}

function putLayer(
  gl: WebGL2RenderingContext,
  texture: WebGLTexture,
  layer: number,
  picture: ImageBitmap,
): void {
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texSubImage3D(
    gl.TEXTURE_2D_ARRAY,
    0,
    0,
    0,
    layer,
    picture.width,
    picture.height,
    1,
    gl.RED,
    gl.UNSIGNED_BYTE,
    picture,
  );
}

function pictureOf(gl: WebGL2RenderingContext): WebGLTexture {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(3));
  smooth(gl, gl.TEXTURE_2D);
  return texture;
}

function putPicture(gl: WebGL2RenderingContext, texture: WebGLTexture, picture: ImageBitmap): void {
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, picture);
}

function targetOf(gl: WebGL2RenderingContext): Target {
  const texture = pictureOf(gl);
  const frame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { texture, frame };
}

function bind(gl: WebGL2RenderingContext, unit: number, kind: GLenum, texture: WebGLTexture): void {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(kind, texture);
}

function drawTo(
  gl: WebGL2RenderingContext,
  frame: WebGLFramebuffer | null,
  [width, height]: readonly [number, number],
): void {
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.viewport(0, 0, width, height);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

async function pictureFile(url: string, signal: AbortSignal): Promise<ImageBitmap> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new StreetPictureError(`${url} answered ${response.status}`);
  return createImageBitmap(await response.blob(), {
    colorSpaceConversion: "none",
    premultiplyAlpha: "none",
  });
}
