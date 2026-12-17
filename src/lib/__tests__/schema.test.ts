import { describe, expect, it } from "vitest";
import { heuristicParse } from "../heuristic";
import { parseExtraction } from "../schema";
import { decodeReport, encodeReport } from "../share";
import type { WorkloadLine } from "../types";

const validLine = {
  modelId: "claude-sonnet-5-5",
  requestsPerMonth: 500_000,
  avgInputTokens: 2000,
  avgOutputTokens: 400,
  taskType: "customer-support",
  quality: "balanced",
  repeatedPrefixPct: 60,
  waitablePct: 10,
  inferredFields: ["waitablePct"],
};

describe("LLM output validation", () => {
  it("accepts a well-formed extraction (string or object, fenced or not)", () => {
    const payload = { lines: [validLine], warnings: [] };
    expect(parseExtraction(payload)?.lines).toHaveLength(1);
    expect(parseExtraction(JSON.stringify(payload))?.lines).toHaveLength(1);
    expect(
      parseExtraction("```json\n" + JSON.stringify(payload) + "\n```")?.lines,
    ).toHaveLength(1);
  });

  it("rejects hallucinated model ids", () => {
    const payload = {
      lines: [{ ...validLine, modelId: "gpt-99-ultra" }],
      warnings: [],
    };
    expect(parseExtraction(payload)).toBeNull();
  });

  it("rejects out-of-range numbers and bad enums", () => {
    expect(
      parseExtraction({
        lines: [{ ...validLine, requestsPerMonth: -5 }],
        warnings: [],
      }),
    ).toBeNull();
    expect(
      parseExtraction({
        lines: [{ ...validLine, repeatedPrefixPct: 140 }],
        warnings: [],
      }),
    ).toBeNull();
    expect(
      parseExtraction({
        lines: [{ ...validLine, taskType: "poetry" }],
        warnings: [],
      }),
    ).toBeNull();
    expect(parseExtraction("not json at all")).toBeNull();
    expect(parseExtraction(null)).toBeNull();
  });
});

describe("heuristic fallback parser", () => {
  it("extracts model, volume and task, and marks guesses as inferred", () => {
    const result = heuristicParse(
      "We run a customer support chatbot on Claude Sonnet 5.5, about 800k requests a month, roughly 2500 input tokens and 350 output tokens each.",
    );
    const first = result.lines[0];
    expect(first.modelId).toBe("claude-sonnet-5-5");
    expect(first.requestsPerMonth).toBe(800_000);
    expect(first.avgInputTokens).toBe(2500);
    expect(first.avgOutputTokens).toBe(350);
    expect(first.taskType).toBe("customer-support");
    expect(first.inferredFields).toContain("repeatedPrefixPct");
  });

  it("always returns a schema-valid line, even for vague text", () => {
    const result = heuristicParse("we use AI for stuff, it costs a lot");
    expect(parseExtraction(result)).not.toBeNull();
  });
});

describe("shareable report encoding", () => {
  it("round-trips workload lines and rejects tampered codes", () => {
    const lines: WorkloadLine[] = [
      {
        id: "x",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 123_456,
        avgInputTokens: 2000,
        avgOutputTokens: 400,
        taskType: "coding",
        quality: "frontier",
        repeatedPrefixPct: 50,
        waitablePct: 0,
      },
    ];
    const decoded = decodeReport(encodeReport(lines));
    expect(decoded).toHaveLength(1);
    expect(decoded?.[0].modelId).toBe("gpt-6.3-astra");
    expect(decoded?.[0].requestsPerMonth).toBe(123_456);
    expect(decodeReport("!!!not-a-report!!!")).toBeNull();
  });
});
