import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #1a1f3d, #2a3060)",
          borderRadius: "6px",
        }}
      >
        <span
          style={{
            fontSize: "22px",
            fontWeight: 800,
            color: "#ffffff",
            letterSpacing: "-1px",
            fontFamily: "system-ui, sans-serif",
          }}
        >
          I
        </span>
      </div>
    ),
    { ...size }
  );
}
