import { ImageResponse } from "next/og";

// Apple touch icon (iOS home screen). Generated at build time so it stays on
// brand without shipping a binary asset. iOS applies its own rounded mask. Uses
// an inline SVG star (matches icon.svg) — no font glyph, so no external fetch.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#6459e5",
        }}
      >
        <svg width="120" height="120" viewBox="0 0 32 32" fill="none">
          <path
            d="M16 4 L18.7 13.3 L28 16 L18.7 18.7 L16 28 L13.3 18.7 L4 16 L13.3 13.3 Z"
            fill="#ffffff"
          />
        </svg>
      </div>
    ),
    { ...size },
  );
}
