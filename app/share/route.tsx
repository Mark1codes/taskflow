import { ImageResponse } from "next/og"

export const dynamic = "force-static"

export function GET() {
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", padding: 76, background: "#f8f8f6", color: "#181818", fontWeight: 700 }}>
      <div style={{ display: "flex", fontSize: 48 }}>TaskFlow</div>
      <div style={{ display: "flex", marginTop: 74, fontSize: 92, letterSpacing: -5 }}>AI task management.</div>
      <div style={{ display: "flex", alignItems: "center", fontSize: 92, letterSpacing: -5 }}>
        <svg width="90" height="90" viewBox="0 0 48 48" style={{ marginRight: 20 }}>
          <path d="M24 0v48M3 12l42 24M3 36l42-24" stroke="#ff601f" strokeWidth="9"/>
        </svg>
        One clear flow.
      </div>
      <div style={{ display: "flex", marginTop: 66, fontSize: 30, color: "#525252" }}>taskflowai.pro</div>
    </div>,
    { width: 1200, height: 630 }
  )
}
