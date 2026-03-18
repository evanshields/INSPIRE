import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default async function Icon() {
  const iconBuffer = await readFile(
    join(process.cwd(), "public/assets/usdv-icon-black.png")
  );
  const iconBase64 = iconBuffer.toString("base64");
  const iconSrc = `data:image/png;base64,${iconBase64}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#ffffff",
          borderRadius: "4px",
        }}
      >
        <img src={iconSrc} width={26} height={28} />
      </div>
    ),
    { ...size }
  );
}
