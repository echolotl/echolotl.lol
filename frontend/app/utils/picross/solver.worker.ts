import {
  solvePicross,
  suggestUniqueAdditions,
  type PicrossHints,
  type PicrossSolveResult,
} from "@echolotl/picross/solver";

export type SolverWorkerRequest = {
  hints: PicrossHints;
  size: { width: number; height: number };
  solution: boolean[][];
};

export type SolverWorkerResponse =
  | { type: "result"; result: PicrossSolveResult }
  | {
      type: "suggestions";
      suggestions: ReturnType<typeof suggestUniqueAdditions>;
    };

self.onmessage = (event: MessageEvent<SolverWorkerRequest>) => {
  const { hints, size, solution } = event.data;
  const result = solvePicross(hints, size);
  self.postMessage({ type: "result", result } satisfies SolverWorkerResponse);
  if (result.solutionCount > 1) {
    const suggestions = suggestUniqueAdditions(solution, Date.now() + 1500);
    self.postMessage({ type: "suggestions", suggestions } satisfies SolverWorkerResponse);
  }
};
