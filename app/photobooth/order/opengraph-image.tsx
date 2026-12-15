import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { photoboothConfig, formatIDR } from "@/config/photobooth";
import { site } from "@/config/site";
import { palette } from "@/lib/theme";

export const alt = `Official Photobooth ${site.name} ${site.edition}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const [brookshireFont, logoBuf, mascotBuf, pixlBuf] = await Promise.all([
  readFile(join(process.cwd(), "app/fonts/EFCOBrookshire-Regular.ttf")),
  readFile(join(process.cwd(), "app/_og/logo.png")),
  readFile(join(process.cwd(), "app/_og/mascot.png")),
  readFile(join(process.cwd(), "app/_og/pixl-logo.png")),
]);

const toPngUri = (buf: Buffer) =>
  `data:image/png;base64,${buf.toString("base64")}`;

export default function PhotoboothOpenGraphImage() {
  const { event, package: pkg } = photoboothConfig;
  const logoSrc = toPngUri(logoBuf);
  const mascotSrc = toPngUri(mascotBuf);
  const pixlSrc = toPngUri(pixlBuf);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        position: "relative",
        background: `linear-gradient(180deg, ${palette.crimson[800]} 0%, ${palette.crimson[950]} 75%)`,
        color: palette.parchment[100],
        padding: "56px 76px",
      }}
    >
      {/* Parchment-gold inner frame */}
      <div
        style={{
          position: "absolute",
          top: 22,
          right: 22,
          bottom: 22,
          left: 22,
          border: `2px solid ${palette.gold[500]}`,
          borderRadius: 14,
          display: "flex",
        }}
      />

      <div style={{ display: "flex", flexDirection: "column", maxWidth: 660 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <img src={logoSrc} alt="" width={78} height={72} />
          <div
            style={{
              fontFamily: "EFCOBrookshire",
              fontSize: 25,
              color: palette.gold[200],
            }}
          >
            {`Official Photobooth ${site.name} ${site.edition}`}
          </div>
        </div>

        <div
          style={{
            marginTop: 22,
            fontFamily: "EFCOBrookshire",
            fontSize: 82,
            lineHeight: 1,
            color: palette.parchment[50],
          }}
        >
          Photobooth
        </div>

        <div
          style={{
            marginTop: 18,
            fontFamily: "EFCOBrookshire",
            fontSize: 32,
            color: palette.gold[200],
          }}
        >
          {`${pkg.name} · ${formatIDR(pkg.price)} / sesi`}
        </div>

        <div
          style={{
            marginTop: 16,
            fontFamily: "EFCOBrookshire",
            fontSize: 22,
            color: palette.parchment[100],
          }}
        >
          {`${event.dateLabel} · ${event.hours}`}
        </div>
        <div
          style={{
            marginTop: 6,
            fontFamily: "EFCOBrookshire",
            fontSize: 22,
            color: palette.parchment[100],
          }}
        >
          {event.location}
        </div>

        <div
          style={{
            marginTop: 28,
            display: "flex",
            alignItems: "center",
            gap: 16,
            background: palette.crimson[900],
            border: `2px solid ${palette.gold[500]}`,
            borderRadius: 8,
            padding: "12px 20px",
            alignSelf: "flex-start",
          }}
        >
          <span
            style={{
              fontFamily: "EFCOBrookshire",
              fontSize: 20,
              color: palette.parchment[200],
            }}
          >
            Official Partner
          </span>
          <img src={pixlSrc} alt="" width={115} height={48} />
        </div>
      </div>

      <img src={mascotSrc} alt="" width={330} height={350} />
    </div>,
    {
      ...size,
      fonts: [
        {
          name: "EFCOBrookshire",
          data: brookshireFont,
          style: "normal",
          weight: 400,
        },
      ],
    },
  );
}
