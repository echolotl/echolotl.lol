import { WeatherScene, type RenderContext } from "../index";
import { SkyGradient } from "./parts/sky";

/** Weather code 0 */
export default class ClearSkyScene extends WeatherScene {
  private sky: SkyGradient = new SkyGradient();
  constructor() {
    super();
  }
  override draw(ctx: RenderContext) {
    super.draw(ctx);
    this.sky.time = this.cycle;
    this.sky.draw(ctx);
  }
}
