import { z } from "zod";

// Deliberately small S1 schema. The stable application contract belongs to S2.
const boxSchema = z.array(z.number()).length(4).nullable();
export const proposalSchema = z.object({
  revisions: z.array(z.object({
    id: z.string(),
    element: z.string(),
    elementType: z.enum(["text", "graphic", "layout"]),
    kind: z.enum(["direct", "indirect"]),
    currentValue: z.string().nullable(),
    newValue: z.string().nullable(),
    operation: z.enum(["replace", "remove", "add", "review"]),
    reason: z.string(),
    sourceQuote: z.string(),
    boundingBox: boxSchema,
  })).max(40),
  questions: z.array(z.string()).max(20),
  conflicts: z.array(z.string()).max(20),
  protectedElements: z.array(z.string()).max(20),
  warnings: z.array(z.string()).max(20),
});

export type Proposal = z.infer<typeof proposalSchema>;
export type Revision = Proposal["revisions"][number];
export type Box = [number, number, number, number];

// Keep cardinality limits in local validation: nested array bounds can exceed
// Gemini's constrained-decoding state budget even for this small response.
export function providerJsonSchema() {
  return JSON.parse(JSON.stringify(z.toJSONSchema(proposalSchema), (key, value) =>
    ["$schema", "minItems", "maxItems"].includes(key) ? undefined : value));
}

export const inputSchema = z.object({
  email: z.string().trim().min(1).max(12000),
  image: z.object({
    mimeType: z.enum(["image/png", "image/jpeg"]),
    base64: z.string().min(1).max(3_900_000),
    extractedText: z.string().max(30000),
  }),
});

export function validBox(box: number[] | null): box is Box {
  return !!box && box.length === 4 &&
    box.every(n => Number.isFinite(n) && n >= 0 && n <= 1000) &&
    box[0] < box[2] && box[1] < box[3];
}
