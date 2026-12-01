import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0A0A0A" }}>
        <svg width="130" height="130" viewBox="0 0 48 48">
          <path d="M19 15.5 10.5 24 19 32.5" stroke="#fff" strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M29.5 13.5 22.5 34.5" stroke="#fff" strokeWidth="3.4" fill="none" strokeLinecap="round" />
          <rect x="31" y="30" width="7.5" height="4.5" rx="1.2" fill="#fff" />
        </svg>
      </div>
    ),
    size,
  );
}
