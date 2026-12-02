// One shared deadline bounds all attempts, not 75 seconds per retry. Leave
// time for validation and the response inside the route/browser's 90 seconds.
export function geminiRequestPolicy(budgetMs = 75_000) {
  return {
    abortSignal: AbortSignal.timeout(budgetMs),
    httpOptions: {
      timeout: budgetMs,
      retryOptions: {
        attempts: 3, initialDelay: 1, maxDelay: 2, expBase: 2, jitter: 1,
        // Quota exhaustion, authentication, unavailable models and bad input
        // require action by the caller, rather than more automatic requests.
        httpStatusCodes: [408, 500, 502, 503, 504],
      },
    },
  };
}

export function geminiFailureDetails(error: unknown) {
  const status = typeof error === "object" && error && "status" in error ? Number(error.status) || 0 : 0;
  let code: string | undefined;
  if (error instanceof Error) {
    try {
      const value = JSON.parse(error.message)?.error?.status;
      if (typeof value === "string" && /^[A-Z_]{1,50}$/.test(value)) code = value;
    } catch { /* Never log arbitrary SDK messages, URLs, bodies or input data. */ }
  }
  return {
    upstreamStatus: status || null,
    upstreamCode: code,
    timedOut: error instanceof Error && /timeout|timed out|abort/i.test(error.name + error.message),
  };
}
