import { describe, expect, it } from "vitest";
import { buildReport, lineCost, optimiseLine } from "../engine";
import { getModel } from "../models";
import type { WorkloadLine } from "../types";

function line(partial: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "test",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 100_000,
    avgInputTokens: 2000,
    avgOutputTokens: 400,
    taskType: "customer-support",
    quality: "balanced",
    repeatedPrefixPct: 0,
    waitablePct: 0,
    ...partial,
  };
}

describe("cost engine", () => {
  it("computes current cost from list prices", () => {
    const model = getModel("gpt-6.3-astra"); // $8 in / $40 out per 1M
    // 100k * 2000 = 200M input tokens -> $1600; 100k * 400 = 40M out -> $1600
    expect(lineCost(model, line())).toBeCloseTo(3200, 6);
  });

  it("downgrades to a cheaper model that still meets the quality bar", () => {
    const result = optimiseLine(line());
    expect(result.recommendedModel.id).not.toBe("gpt-6.3-astra");
    expect(
      result.recommendedModel.capability["customer-support"],
    ).toBeGreaterThanOrEqual(74); // balanced threshold
    expect(result.optimisedCost).toBeLessThan(result.currentCost);
    expect(result.levers.downgrade).toBeGreaterThan(0);
  });

  it("never recommends a model below a frontier quality bar", () => {
    const result = optimiseLine(
      line({ taskType: "reasoning", quality: "frontier" }),
    );
    expect(result.recommendedModel.capability.reasoning).toBeGreaterThanOrEqual(88);
    for (const option of result.topOptions) {
      expect(option.model.capability.reasoning).toBeGreaterThanOrEqual(88);
    }
  });

  it("does not double-count: lever contributions sum exactly to the saving", () => {
    const report = buildReport([
      line({ repeatedPrefixPct: 70, waitablePct: 50 }),
      line({
        id: "b",
        modelId: "claude-opus-5-5",
        taskType: "summarisation",
        requestsPerMonth: 60_000,
        avgInputTokens: 12_000,
        avgOutputTokens: 800,
        repeatedPrefixPct: 30,
        waitablePct: 90,
      }),
    ]);
    const leverSum =
      report.levers.downgrade +
      report.levers.routing +
      report.levers.batch +
      report.levers.caching;
    expect(leverSum).toBeCloseTo(report.monthlySaving, 6);
    expect(report.optimisedMonthly).toBeGreaterThanOrEqual(0);
    expect(report.annualSaving).toBeCloseTo(report.monthlySaving * 12, 6);
  });

  it("caching only applies to the non-batch share (no stacking double-count)", () => {
    const allWaitable = optimiseLine(
      line({ modelId: "claude-sonnet-5-5", repeatedPrefixPct: 100, waitablePct: 100 }),
    );
    expect(allWaitable.levers.caching).toBeCloseTo(0, 6);
    expect(allWaitable.levers.batch).toBeGreaterThan(0);

    const noneWaitable = optimiseLine(
      line({ modelId: "claude-sonnet-5-5", repeatedPrefixPct: 100, waitablePct: 0 }),
    );
    expect(noneWaitable.levers.caching).toBeGreaterThan(0);
    expect(noneWaitable.levers.batch).toBeCloseTo(0, 6);
  });

  it("gives no batch saving where no batch price is verified", () => {
    const result = optimiseLine(
      line({
        modelId: "deepseek-flash",
        taskType: "extraction",
        quality: "good-enough",
        waitablePct: 100,
        repeatedPrefixPct: 0,
      }),
    );
    // Recommended model may differ; batch saving must come only from
    // models with a verified batch discount. DeepSeek itself has none.
    if (result.recommendedModel.provider === "DeepSeek") {
      expect(result.levers.batch).toBeCloseTo(0, 6);
    }
  });

  it("flags an already-efficient workload honestly", () => {
    const report = buildReport([
      line({
        modelId: "ministral-3-3b",
        taskType: "extraction",
        quality: "good-enough",
        requestsPerMonth: 10_000,
        avgInputTokens: 500,
        avgOutputTokens: 100,
      }),
    ]);
    expect(report.monthlySaving).toBeLessThan(50);
    expect(report.alreadyEfficient).toBe(true);
  });

  it("Meterline 20% is separate from the headline optimised figure", () => {
    const report = buildReport([line()]);
    expect(report.meterlineMonthly).toBeCloseTo(report.optimisedMonthly * 0.8, 6);
    expect(report.monthlySaving).toBeCloseTo(
      report.currentMonthly - report.optimisedMonthly,
      6,
    );
  });
});
