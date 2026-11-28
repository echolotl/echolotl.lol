import { getHints } from "@echolotl/picross";
import { generateSolvableSolution } from "@echolotl/picross/solver";
import { savePicrossPuzzle } from "@echolotl/picross/file";
import { mulberry32 } from "@echolotl/picross/daily";

self.onmessage = (event: MessageEvent<string>) => {
  try {
    const random = mulberry32(event.data);
    const side = () => 5 + Math.floor(random() * 16);
    const size = { width: side(), height: side() };
    const solution = generateSolvableSolution(
      size,
      getHints,
      300,
      5000,
      random,
      true,
    );
    const now = new Date().toISOString();
    const bytes = savePicrossPuzzle({
      size,
      solution,
      palette: {
        colors: [],
        indices: solution.map((row) => row.map(() => null)),
      },
      metadata: { created_at: now, modified_at: now },
    });
    self.postMessage({ bytes });
  } catch (error) {
    self.postMessage({
      error: error instanceof Error ? error.message : String(error),
    });
  }
};
