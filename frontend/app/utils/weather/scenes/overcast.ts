import { WeatherScene, type RenderContext } from "../index";
import { OVERCAST_SKY_KEYFRAMES, SkyGradient } from "./parts/sky";

/** Weather code 3 */
export default class OvercastScene extends WeatherScene {
  private sky = new SkyGradient(OVERCAST_SKY_KEYFRAMES);
  override draw(ctx: RenderContext) {
    this.sky.draw(ctx);
    super.draw(ctx);
  }
}
