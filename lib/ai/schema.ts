import { z } from "zod";
import { analysisSchema, clarificationSchema, conflictSchema, locationSchema, protectionSchema, revisionSchema } from "../contracts.ts";

// Derive from S2; review fields belong to the application. Incoming boxes are
// permissive so an invalid location does not discard a valid change proposal.
const proposedLocation = locationSchema.omit({ status: true }).extend({ boundingBox: z.array(z.number()).nullable() });
export const proposalSchema = analysisSchema.extend({
  revisions: z.array(revisionSchema.omit({ status: true, reviewNote: true }).extend({
    location: proposedLocation,
    kind: revisionSchema.shape.kind.describe("direct: email explicitly instructs this artwork element change; indirect: element discovered from an upstream product change, such as an illustration implied by flavour. Classify each element separately."),
  })).max(100),
  clarifications: z.array(clarificationSchema.omit({ answer: true, status: true, resolution: true })).max(50),
  conflicts: z.array(conflictSchema.omit({ resolutionNote: true })).max(50),
  protectedElements: z.array(protectionSchema.omit({ status: true }).extend({ location: proposedLocation })).max(50),
});

export function providerJsonSchema() {
  // S1 found nested cardinality constraints exceeded Gemini's grammar budget.
  // Local validation still enforces these limits after generation.
  return JSON.parse(JSON.stringify(z.toJSONSchema(proposalSchema), (key, value) =>
    ["$schema", "minItems", "maxItems", "minLength", "maxLength", "minimum", "maximum"].includes(key) ? undefined : value));
}
