import QRCode from "qrcode";

const DEFAULT_QUIET_ZONE = 3;

function buildQrSvgPath(
  value: string,
  quietZone = DEFAULT_QUIET_ZONE,
): { totalSize: number; pathData: string } {
  const qr = QRCode.create(value || "ARTHAVERA-2K26", {
    errorCorrectionLevel: "M",
  });
  const moduleCount = qr.modules.size;
  const data = qr.modules.data;
  const totalSize = moduleCount + quietZone * 2;

  const segments: string[] = [];
  for (let r = 0; r < moduleCount; r++) {
    const rowOffset = r * moduleCount;
    for (let c = 0; c < moduleCount; c++) {
      if (data[rowOffset + c]) {
        segments.push(`M${c + quietZone} ${r + quietZone}h1v1h-1z`);
      }
    }
  }

  return {
    totalSize,
    pathData: segments.join(""),
  };
}

export function QrMatrixSvg({
  seed = "ARTHAVERA-2K26",
  className = "size-52 sm:size-56",
  ariaLabel,
  quietZone = DEFAULT_QUIET_ZONE,
}: {
  seed?: string;
  className?: string;
  ariaLabel: string;
  quietZone?: number;
}) {
  const { totalSize, pathData } = buildQrSvgPath(seed, quietZone);

  return (
    <svg
      viewBox={`0 0 ${totalSize} ${totalSize}`}
      className={className}
      role="img"
      aria-label={ariaLabel}
      shapeRendering="crispEdges"
    >
      <rect
        width={totalSize}
        height={totalSize}
        fill="rgb(255 255 255)"
      />
      <path d={pathData} fill="rgb(0 0 0)" />
    </svg>
  );
}

export async function renderQrPng(
  seed = "ARTHAVERA-2K26",
): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  await QRCode.toCanvas(canvas, seed || "ARTHAVERA-2K26", {
    errorCorrectionLevel: "M",
    margin: 4,
    width: 900,
  });
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}
