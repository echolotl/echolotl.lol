import { WeatherScene, type RenderContext } from "../index";
import { SkyGradient } from "./parts/sky";

/** Weather code 2 */
export default class PartlyCloudyScene extends WeatherScene {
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
