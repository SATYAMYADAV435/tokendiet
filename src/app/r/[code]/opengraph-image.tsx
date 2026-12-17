import { ImageResponse } from "next/og";
import { buildReport, formatUSD } from "@/lib/engine";
import { decodeReport } from "@/lib/share";

export const alt = "TokenDiet savings report";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

type Props = { params: Promise<{ code: string }> };

export default async function OgImage({ params }: Props) {
  const { code } = await params;
  const lines = decodeReport(code);
  const report = lines ? buildReport(lines) : null;

  const saving = report ? formatUSD(report.monthlySaving) : "$0";
  const current = report ? formatUSD(report.currentMonthly) : "$0";
  const optimised = report ? formatUSD(report.optimisedMonthly) : "$0";
  const pct = report ? report.savingPct.toFixed(0) : "0";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "72px",
          backgroundColor: "#09090b",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 36, fontWeight: 700 }}>
          Token<span style={{ color: "#34d399" }}>Diet</span>
          <span style={{ color: "#a1a1aa", fontSize: 24, fontWeight: 400 }}>
            {"  "}by Meterline
          </span>
        </div>
        <div style={{ display: "flex", marginTop: 48, fontSize: 30, color: "#a1a1aa" }}>
          This workload could save
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 120,
            fontWeight: 800,
            color: "#34d399",
            lineHeight: 1.1,
          }}
        >
          {saving}/mo
        </div>
        <div style={{ display: "flex", marginTop: 32, fontSize: 34, color: "#e4e4e7" }}>
          {current}/mo → {optimised}/mo · {pct}% cheaper
        </div>
        <div style={{ display: "flex", marginTop: 48, fontSize: 26, color: "#a1a1aa" }}>
          Downgrade · route · batch · cache — with the maths shown.
        </div>
      </div>
    ),
    size,
  );
}
