import "server-only";
import { analyzeRequestSchema, analyzeResponseSchema } from "../../../lib/contracts";
import type { AnalyzeResponse } from "../../../lib/contracts";
import { analyzeArtwork } from "../../../lib/ai/gemini";
import { InvalidAnalysisError } from "../../../lib/ai/normalize";

export const runtime = "nodejs";
export const maxDuration = 90;

function failure(status: number, code: string, message: string, retryable = false) {
  const body: AnalyzeResponse = { success: false, error: { code, message, retryable } };
  return Response.json(analyzeResponseSchema.parse(body), { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  let input;
  try {
    const body = await request.text();
    if (new TextEncoder().encode(body).length >= 4_000_000) return failure(413, "REQUEST_TOO_LARGE", "Select fewer or smaller artwork pages.");
    const parsed = analyzeRequestSchema.safeParse(JSON.parse(body));
    if (!parsed.success) return failure(400, "INVALID_REQUEST", "Supply an email, total page count, 1–4 selected images, and clarification answers.");
    input = parsed.data;
    if (new Set(input.answers.map(a => a.id)).size !== input.answers.length) return failure(400, "INVALID_REQUEST", "Clarification answer IDs must be unique.");
    for (const page of input.pages) {
      if (!/^[A-Za-z0-9+/]+={0,2}$/.test(page.base64) || page.base64.length % 4 !== 0) return failure(422, "INVALID_IMAGE", "Artwork image data is invalid.");
      const bytes = Buffer.from(page.base64, "base64");
      const valid = page.mimeType === "image/jpeg" ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
        : bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
      if (!valid) return failure(422, "INVALID_IMAGE", "Artwork data does not match its image type.");
    }
  } catch { return failure(400, "INVALID_REQUEST", "The analysis request must contain valid JSON."); }
  if (!process.env.GEMINI_API_KEY) return failure(503, "AI_CONFIGURATION_ERROR", "Configure GEMINI_API_KEY on the server.");
  try {
    const result = await analyzeArtwork(input);
    return Response.json(analyzeResponseSchema.parse({ success: true, ...result }), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof InvalidAnalysisError) return failure(502, "AI_RESPONSE_INVALID", error.message, true);
    const status = typeof error === "object" && error && "status" in error ? Number(error.status) : 0;
    if (status === 429) return failure(429, "AI_QUOTA_EXCEEDED", "Gemini quota is exhausted. Retry later; no paid fallback is enabled.", true);
    if (status === 503) return failure(503, "AI_UNAVAILABLE", "Gemini is temporarily overloaded. Retry later.", true);
    if (status === 401 || status === 403 || status === 404) return failure(503, "AI_CONFIGURATION_ERROR", "Check the server API key, project access, and configured model.");
    if (error instanceof Error && /timeout|timed out|abort/i.test(error.name + error.message)) return failure(504, "AI_TIMEOUT", "Gemini analysis timed out. Retry with fewer pages.", true);
    return failure(502, "AI_PROVIDER_ERROR", "Gemini could not complete the analysis. Your inputs are preserved.", true);
  }
}
