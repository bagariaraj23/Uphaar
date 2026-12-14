/** Server-side timing for a single named step. Opt in with UPHAAR_TIMING=1, or always in development. */
export async function timed<T>(label: string, run: () => Promise<T>): Promise<T> {
  const start = performance.now();
  try {
    return await run();
  } finally {
    if (process.env.NODE_ENV === "development" || process.env.UPHAAR_TIMING === "1") {
      console.log(JSON.stringify({ timing: label, durationMs: Math.round(performance.now() - start) }));
    }
  }
}
