import type { WeatherScene } from "../index";
import type { WeatherCode } from "../openmeteo";

type SceneLoader = () => Promise<{ default: new () => WeatherScene }>;

// Scenes are loaded lazily so only the one matching the current weather is fetched.
const loaders: Record<WeatherCode, SceneLoader> = {
  0: () => import("./clear-sky"),
  1: () => import("./mainly-clear"),
  2: () => import("./partly-cloudy"),
  3: () => import("./overcast"),
  45: () => import("./fog"),
  48: () => import("./rime-fog"),
  51: () => import("./light-drizzle"),
  53: () => import("./moderate-drizzle"),
  55: () => import("./dense-drizzle"),
  56: () => import("./light-freezing-drizzle"),
  57: () => import("./dense-freezing-drizzle"),
  61: () => import("./light-rain"),
  63: () => import("./moderate-rain"),
  65: () => import("./heavy-rain"),
  66: () => import("./light-freezing-rain"),
  67: () => import("./heavy-freezing-rain"),
  71: () => import("./light-snow"),
  73: () => import("./moderate-snow"),
  75: () => import("./heavy-snow"),
  77: () => import("./snow-grains"),
  80: () => import("./light-rain-showers"),
  81: () => import("./moderate-rain-showers"),
  82: () => import("./violent-rain-showers"),
  85: () => import("./light-snow-showers"),
  86: () => import("./heavy-snow-showers"),
  95: () => import("./thunderstorm"),
  96: () => import("./thunderstorm-hail"),
  99: () => import("./severe-thunderstorm"),
};

export async function createWeatherScene(
  code: WeatherCode,
  time?: Date,
): Promise<WeatherScene> {
  const loader = loaders[code];
  if (!loader) throw new Error(`No weather scene for code ${code}`);
  const scene = new (await loader()).default();
  if (time) scene.setTimeOfDay(time);
  return scene;
}
