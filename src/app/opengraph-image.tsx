import { ImageResponse } from "next/og";

export const alt = "Sujoy Ghoshal — Building Digital Experiences That Drive Results.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OG() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#050505",
          color: "#fff",
          padding: 72,
          backgroundImage: "radial-gradient(circle at 80% 0%, rgba(255,255,255,.12), transparent 55%)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <svg width="64" height="64" viewBox="0 0 48 48">
            <rect width="48" height="48" rx="12" fill="#fff" />
            <path d="M19 15.5 10.5 24 19 32.5" stroke="#050505" strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M29.5 13.5 22.5 34.5" stroke="#050505" strokeWidth="3.4" fill="none" strokeLinecap="round" />
            <rect x="31" y="30" width="7.5" height="4.5" rx="1.2" fill="#050505" />
          </svg>
          <div style={{ fontSize: 34, fontWeight: 600, letterSpacing: -1 }}>Sujoy Ghoshal</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.02, letterSpacing: -3, maxWidth: 980 }}>Turning Ideas Into Powerful Digital Experiences.</div>
          <div style={{ marginTop: 28, fontSize: 28, color: "#A1A1AA" }}>Java Full Stack Developer · Spring Boot · React · Node.js</div>
        </div>
      </div>
    ),
    size,
  );
}
