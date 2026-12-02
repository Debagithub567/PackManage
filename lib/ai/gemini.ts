import "server-only";
import { GoogleGenAI } from "@google/genai";
import type { AnalyzeRequest } from "../contracts";
import { analysisContents, systemPrompt } from "./prompt";
import { providerJsonSchema } from "./schema";
import { InvalidAnalysisError, normalizeAnalysis } from "./normalize";
import { geminiFailureDetails, geminiRequestPolicy } from "./request-policy";

export async function analyzeArtwork(request: AnalyzeRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_NOT_CONFIGURED");
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const start = Date.now();
  const response = await new GoogleGenAI({ apiKey }).models.generateContent({
    model, contents: analysisContents(request),
    config: { systemInstruction: systemPrompt, responseMimeType: "application/json",
      responseJsonSchema: providerJsonSchema(), maxOutputTokens: 16000,
      ...geminiRequestPolicy() },
  }).catch((error: unknown) => {
    console.error("Gemini analysis failed", { model, elapsedMs: Date.now() - start, ...geminiFailureDetails(error) });
    throw error;
  });
  if (response.candidates?.[0]?.finishReason !== "STOP" || !response.text) throw new InvalidAnalysisError("AI returned an incomplete or blocked analysis.");
  let value: unknown;
  try { value = JSON.parse(response.text); } catch { throw new InvalidAnalysisError("AI returned invalid JSON."); }
  return { analysis: normalizeAnalysis(value, request), model, elapsedMs: Date.now() - start };
}
