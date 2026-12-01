import type {
  PicrossHints,
  PicrossSolveResult,
} from "@echolotl/picross/solver";
import type {
  SolverWorkerRequest,
  SolverWorkerResponse,
} from "~/utils/picross/solver.worker";

const DEBOUNCE_MS = 150;
const LONG_RUNNING_MS = 30000;

// This exists so that we can use a worker to solve Picross puzzles off the main thread.
// As a bonus, it also comes with a loading state and stuff
export function usePicrossSolver() {
  const result = ref<PicrossSolveResult | null>(null);
  const solving = ref(false);
  const takingLong = ref(false);
  const suggestions = ref<{ cells: { x: number; y: number }[]; complete: boolean } | null>(null);
  const findingSuggestions = ref(false);
  const suggestionsError = ref(false);

  let worker: Worker | null = null;
  let debounceTimer: ReturnType<typeof setTimeout> | undefined;
  let longRunningTimer: ReturnType<typeof setTimeout> | undefined;

  function stopWorker() {
    clearTimeout(longRunningTimer);
    takingLong.value = false;
    worker?.terminate();
    worker = null;
  }

  function run(request: SolverWorkerRequest) {
    stopWorker();
    const current = new Worker(
      new URL("../utils/picross/solver.worker.ts", import.meta.url),
      { type: "module" },
    );
    worker = current;
    solving.value = true;
    takingLong.value = false;
    longRunningTimer = setTimeout(() => {
      takingLong.value = true;
    }, LONG_RUNNING_MS);

    current.onmessage = (event: MessageEvent<SolverWorkerResponse>) => {
      if (event.data.type === "result") {
        result.value = event.data.result;
        solving.value = false;
        clearTimeout(longRunningTimer);
        takingLong.value = false;
        findingSuggestions.value = event.data.result.solutionCount > 1;
        if (!findingSuggestions.value) stopWorker();
      } else {
        suggestions.value = event.data.suggestions;
        findingSuggestions.value = false;
        stopWorker();
      }
    };
    current.onerror = (error) => {
      console.error("Picross solver worker failed", error);
      stopWorker();
      if (findingSuggestions.value) {
        findingSuggestions.value = false;
        suggestionsError.value = true;
        return;
      }
      result.value = {
        solutionCount: 0,
        logicSolvable: false,
        solution: null,
        unknownCount: 0,
      };
      solving.value = false;
      findingSuggestions.value = false;
    };

    current.postMessage(request);
  }

  function solve(
    hints: PicrossHints,
    size: { width: number; height: number },
    solution: boolean[][],
  ) {
    clearTimeout(debounceTimer);
    stopWorker();
    result.value = null;
    suggestions.value = null;
    findingSuggestions.value = false;
    suggestionsError.value = false;
    // Hints may be reactive proxies, which can't be posted to a worker
    const request: SolverWorkerRequest = {
      hints: JSON.parse(JSON.stringify(hints)),
      size: { width: size.width, height: size.height },
      solution: solution.map((row) => [...row]),
    };
    solving.value = true;
    debounceTimer = setTimeout(() => run(request), DEBOUNCE_MS);
  }

  function cancel() {
    clearTimeout(debounceTimer);
    stopWorker();
    solving.value = false;
    findingSuggestions.value = false;
    suggestions.value = null;
    suggestionsError.value = false;
    result.value = null;
  }

  if (getCurrentScope()) onScopeDispose(cancel);

  return { result, solving, takingLong, suggestions, findingSuggestions, suggestionsError, solve, cancel };
}
