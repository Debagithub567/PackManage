import { analyzeRequestSchema, analyzeResponseSchema } from "./contracts.ts";
import type { AnalyzeResponse } from "./contracts.ts";
import type { WorkspaceServices } from "./frontend";

const failure = (code: string, message: string, retryable: boolean): AnalyzeResponse => ({ success: false, error: { code, message, retryable } });

export const analyze: WorkspaceServices["analyze"] = async request => {
  const parsed = analyzeRequestSchema.safeParse(request);
  if (!parsed.success) return failure("INVALID_REQUEST", "Check the email and selected artwork pages.", false);
  const body = JSON.stringify(parsed.data);
  if (new TextEncoder().encode(body).length >= 4_000_000) return failure("REQUEST_TOO_LARGE", "Select fewer or smaller artwork pages.", false);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90000);
  try {
    const response = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body, signal: controller.signal });
    let data: unknown;
    try { data = await response.json(); } catch { return failure("HTTP_ERROR", `Analysis failed (HTTP ${response.status}). Try again.`, response.status >= 500); }
    const result = analyzeResponseSchema.safeParse(data);
    if (!result.success || (result.data.success && !response.ok)) return failure("INVALID_RESPONSE", "The analysis service returned an invalid response.", true);
    return result.data;
  } catch {
    return failure(controller.signal.aborted ? "AI_TIMEOUT" : "NETWORK_ERROR",
      controller.signal.aborted ? "Analysis timed out. Retry with fewer pages." : "Cannot reach the analysis service. Check your connection and retry.", true);
  } finally { clearTimeout(timer); }
};
