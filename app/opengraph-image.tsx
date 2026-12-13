import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { site } from "@/config/site";
import { palette } from "@/lib/theme";

export const alt = `${site.name} ${site.edition} — ${site.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const [brookshireFont, romanticsFont, logoBuf, queenBuf, kingBuf] = await Promise.all([
  readFile(join(process.cwd(), "app/fonts/EFCOBrookshire-Regular.ttf")),
  readFile(join(process.cwd(), "app/fonts/NewRomantics-Regular.ttf")),
  readFile(join(process.cwd(), "app/_og/logo.png")),
  readFile(join(process.cwd(), "app/_og/queen.png")),
  readFile(join(process.cwd(), "app/_og/king.png")),
]);

const toPngUri = (buf: Buffer) => `data:image/png;base64,${buf.toString("base64")}`;

export default function OpenGraphImage() {
  const logoSrc = toPngUri(logoBuf);
  const queenSrc = toPngUri(queenBuf);
  const kingSrc = toPngUri(kingBuf);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          background: `linear-gradient(180deg, ${palette.crimson[500]} 0%, ${palette.crimson[700]} 55%, ${palette.crimson[800]} 100%)`,
          color: palette.parchment[50],
          padding: 48,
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
            border: `4px solid ${palette.gold[200]}`,
            borderRadius: 14,
            display: "flex",
          }}
        />

        {/* Queen & King framing */}
        <img
          src={queenSrc}
          alt=""
          width={260}
          height={361}
          style={{ position: "absolute", bottom: 26, left: 48 }}
        />
        <img
          src={kingSrc}
          alt=""
          width={268}
          height={355}
          style={{ position: "absolute", bottom: 26, right: 48 }}
        />

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            maxWidth: 620,
          }}
        >
          <img src={logoSrc} alt="" width={280} height={260} />
          <div
            style={{
              marginTop: 10,
              fontFamily: "NewRomantics",
              fontSize: 40,
              color: palette.parchment[50],
            }}
          >
            {site.tagline}
          </div>
          <div
            style={{
              marginTop: 18,
              fontFamily: "EFCOBrookshire",
              fontSize: 28,
              color: palette.gold[200],
              letterSpacing: 1,
            }}
          >
            {site.subtitle}
          </div>
          <div
            style={{
              marginTop: 8,
              fontFamily: "EFCOBrookshire",
              fontSize: 22,
              color: palette.parchment[100],
            }}
          >
            {`${site.dateLabel} · ${site.location}`}
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "EFCOBrookshire", data: brookshireFont, style: "normal", weight: 400 },
        { name: "NewRomantics", data: romanticsFont, style: "normal", weight: 400 },
      ],
    },
  );
}
