//#region PICROSS CONSTANTS

import type { PicrossInputMode, PicrossInputModeDefinition } from "./picross";
import type { GuestbookInputModeDefinition } from "./guestbook";
import { toggleTo } from "./picross";
import {
  MIN_BOARD_SIZE,
  MAX_BOARD_SIZE,
  MAGIC_HEADER,
  CURRENT_MAJOR_VERSION,
  CURRENT_MINOR_VERSION,
  MAX_PALETTE_SIZE,
  MAX_COLOR_BYTES,
  FILE_EXTENSION,
} from "@echolotl/picross";

/** The size of each tile in the Picross grid, in pixels. */
const TILE_SIZE = 30;
/** The size of the paint dot used when painting over a non-filled tile, in pixels. */
const PAINT_DOT_SIZE = 10;
/** The font size used for the hint numbers, in pixels. */
const HINT_FONT_SIZE = 14;
/** The line height used for the hint numbers, in pixels. */
const HINT_LINE_HEIGHT = 20;
/** The padding below of the column hints, in pixels. */
const COLUMN_HINTS_PADDING = 8;
/** The padding to the right of the row hints, in pixels. */
const ROW_HINTS_PADDING = 16;
/** The gap between row hints, in pixels. */
const ROW_HINT_GAP = 8;
/** The time the colors stay fully visible between pulses, in milliseconds. */
const REVEAL_PAUSE_MS = 8000;
/** The duration of each pulse that reveals the placed tiles underneath, in milliseconds. */
const REVEAL_PULSE_MS = 3000;
/** The maximum number of undo history entries. */
const UNDO_HISTORY_LIMIT = 100;
/** The default board size. */
const DEFAULT_BOARD_SIZE = 10;

/**
 * All input modes available for the Picross game.
 */
const PICROSS_INPUT_MODES = {
  fill: {
    icon: "edit",
    keys: ["KeyB", "Key1"],
    resolve: (current, button, editor) => {
      if (editor) return toggleTo(current, button === 2 ? "empty" : "filled");
      return toggleTo(current, button === 2 ? "marked" : "filled");
    },
  },
  mark: {
    icon: "close",
    keys: ["KeyM", "Key2"],
    resolve: (current, button, editor) => {
      if (editor) return {};
      return toggleTo(current, button === 2 ? "filled" : "marked");
    },
  },
  erase: {
    icon: "erase",
    keys: ["KeyE", "Key3"],
    resolve: (current, button, editor) =>
      editor ? { state: "empty", color: null } : { state: "empty" },
  },
  paint: {
    icon: "palette",
    keys: ["KeyP", "Key4"],
    optIn: true,
    resolve: (current, button, editor, paintIndex) => {
      if (!editor) return {};
      // No paint index means the default tile color
      return { color: button === 2 ? null : (paintIndex ?? null) };
    },
  },
} as const satisfies Record<string, PicrossInputModeDefinition>;

/** The default input mode for the Picross game. */
const DEFAULT_INPUT_MODE = Object.keys(
  PICROSS_INPUT_MODES,
)[0] as PicrossInputMode;

/** The definitions of all input modes for the Picross game. */
const INPUT_MODE_DEFINITIONS: Record<
  PicrossInputMode,
  PicrossInputModeDefinition
> = PICROSS_INPUT_MODES;

//#endregion PICROSS CONSTANTS

//#region CANVAS CONSTANTS

/** Colors that can be used on canvasses */
interface CanvasColors {
  distant: string;
  text: string;
  solid: string;
  inverted_solid: string;
  primary: string;
  background: string;
  surface: string;
  gray: string;
  error: string;
}

/**
 * The current canvas colors, initialized lazily.
 * If you have a problem with my constants file having a mutable object explode
 */
let CANVAS_COLORS: CanvasColors | undefined;

/** Initialize the board colors based on the current CSS variables. */
export const initializeCanvasColors = (
  force: boolean = false,
): CanvasColors => {
  if (CANVAS_COLORS && !force) return CANVAS_COLORS;
  const style = window.getComputedStyle(document.documentElement);
  const invertedSolid = style.getPropertyValue("--inverted-solid").trim();
  const solid = style.getPropertyValue("--solid").trim();
  CANVAS_COLORS = {
    distant: style.getPropertyValue("--distant"),
    text: style.getPropertyValue("--text"),
    solid,
    inverted_solid: invertedSolid,
    primary: style.getPropertyValue("--primary"),
    background: style.getPropertyValue("--background"),
    surface: style.getPropertyValue("--surface"),
    gray: `color-mix(in srgb, ${invertedSolid} 40%, ${solid})`,
    error: style.getPropertyValue("--red"),
  };
  return CANVAS_COLORS;
};
//#endregion CANVAS CONSTANTS

//#region GUESTBOOK CONSTANTS

/** The maximum zoom level for the canvas. */
const MAX_ZOOM = 2;
/** The minimum zoom level for the canvas. */
const MIN_ZOOM = 0.5;
/** The default zoom level for the canvas. */
const DEFAULT_ZOOM = 1;
/** The number of layers in the canvas. */
const LAYER_COUNT = 3;
/** The minimum stabilization value for the brush. */
const MIN_STABILIZATION = 0;
/** The maximum stabilization value for the brush. */
const MAX_STABILIZATION = 200;
/** The default stabilization value for the brush. */
const DEFAULT_STABILIZATION = 25;
/** The default brush size for the canvas. */
const DEFAULT_BRUSH_SIZE = 5;

/**
 * The available input modes for interacting with the canvas.
 */
const GUESTBOOK_INPUT_MODES = {
  draw: { icon: "edit", keys: ["KeyB", "Digit1"] },
  erase: { icon: "erase", keys: ["KeyE", "Digit2"] },
  select: { icon: "select", keys: ["KeyV", "Digit3"] },
  pan: { icon: "grab", keys: ["KeyH", "Digit4"] },
  fill: { icon: "fill", keys: ["KeyG", "Digit5"] },
} as const satisfies Record<string, GuestbookInputModeDefinition>;

//#endregion GUESTBOOK CONSTANTS

const MASONRY_COLUMN_GAP = 16;
const MASONRY_MINIMUM_COLUMN_WIDTH = 180;

export {
  TILE_SIZE,
  PAINT_DOT_SIZE,
  HINT_FONT_SIZE,
  HINT_LINE_HEIGHT,
  COLUMN_HINTS_PADDING,
  REVEAL_PAUSE_MS,
  ROW_HINTS_PADDING,
  ROW_HINT_GAP,
  UNDO_HISTORY_LIMIT,
  REVEAL_PULSE_MS,
  DEFAULT_INPUT_MODE,
  CANVAS_COLORS,
  CANVAS_COLORS as BOARD_COLORS,
  MIN_BOARD_SIZE,
  MAX_BOARD_SIZE,
  MIN_STABILIZATION,
  MAX_STABILIZATION,
  DEFAULT_STABILIZATION,
  MIN_ZOOM,
  MAX_ZOOM,
  DEFAULT_ZOOM,
  LAYER_COUNT,
  DEFAULT_BRUSH_SIZE,
  DEFAULT_BOARD_SIZE,
  PICROSS_INPUT_MODES,
  INPUT_MODE_DEFINITIONS,
  GUESTBOOK_INPUT_MODES,
  MAGIC_HEADER,
  CURRENT_MAJOR_VERSION,
  CURRENT_MINOR_VERSION,
  MAX_PALETTE_SIZE,
  MAX_COLOR_BYTES,
  FILE_EXTENSION,
  MASONRY_COLUMN_GAP,
  MASONRY_MINIMUM_COLUMN_WIDTH,
};
