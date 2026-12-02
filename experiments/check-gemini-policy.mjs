import assert from "node:assert/strict";
import { GoogleGenAI } from "@google/genai";
import { geminiFailureDetails, geminiRequestPolicy } from "../lib/ai/request-policy.ts";

// Exercise the installed SDK's HTTP behavior without spending API quota.
async function scenario(statuses, budgetMs = 75_000, stall = false) {
  let calls = 0;
  const policy = geminiRequestPolicy(budgetMs);
  const started = Date.now();
  try {
    const response = await new GoogleGenAI({ apiKey: "offline-test-key" }).models.generateContent({
      model: "offline-test-model", contents: "test",
      config: { ...policy, httpOptions: { ...policy.httpOptions,
        fetch: async (_url, init) => {
          calls++;
          assert(init.signal, "SDK must pass the shared deadline to fetch");
          init.signal.throwIfAborted();
          if (stall) await new Promise((_, reject) => {
            init.signal.addEventListener("abort", () => reject(init.signal.reason), { once: true });
          });
          const status = statuses[Math.min(calls - 1, statuses.length - 1)];
          return Response.json(status === 200
            ? { candidates: [{ content: { parts: [{ text: "ok" }], role: "model" }, finishReason: "STOP" }] }
            : { error: { code: status, status: status === 503 ? "UNAVAILABLE" : "TEST_ERROR", message: "offline provider failure" } }, { status });
        },
      } },
    });
    return { calls, text: response.text, elapsedMs: Date.now() - started };
  } catch (error) { return { calls, error, elapsedMs: Date.now() - started }; }
}

assert.equal((await scenario([503, 502, 200])).text, "ok");
const exhausted = await scenario([503]);
assert.equal(exhausted.calls, 3);
assert.equal(exhausted.error.status, 503);
assert.deepEqual(geminiFailureDetails(exhausted.error), {
  upstreamStatus: 503, upstreamCode: "UNAVAILABLE", timedOut: false,
});
for (const status of [400, 401, 403, 404, 429]) {
  const result = await scenario([status]);
  assert.equal(result.calls, 1, `HTTP ${status} must not be retried`);
  assert.equal(result.error.status, status);
}
// An abort must stop the entire retry sequence, including a stalled attempt.
const keepAlive = setInterval(() => {}, 1000);
try {
  const deadline = await scenario([200], 40, true);
  assert(deadline.error);
  assert.equal(deadline.calls, 1);
  assert(deadline.elapsedMs < 5000, "Shared deadline bounds retries");
  assert.equal(geminiFailureDetails(deadline.error).timedOut, true);
} finally { clearInterval(keepAlive); }
assert.deepEqual(geminiFailureDetails(new Error("secret input https://private.invalid?key=secret")), {
  upstreamStatus: null, upstreamCode: undefined, timedOut: false,
});
console.log("Gemini SDK policy passed: transient recovery, three-attempt cap, no auth/input/quota retries, shared deadline, sanitized diagnostics.");
