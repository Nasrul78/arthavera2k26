const QR_SIZE = 25;

function seedToNumber(seed: string): number {
  let h = 11;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) | 0;
  }
  return Math.abs(h) || 11;
}

/** Deterministic 25x25 QR-style matrix seeded by payment/ticket identifier. */
export function buildQrMatrix(seed = "ARTHAVERA-2K26"): [number, number][] {
  const cells: [number, number][] = [];
  const salt = seedToNumber(seed);

  const inFinder = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= QR_SIZE - 7) || (r >= QR_SIZE - 7 && c < 7);

  const isFinderOn = (r: number, c: number) => {
    const lr = r >= QR_SIZE - 7 ? r - (QR_SIZE - 7) : r;
    const lc = c >= QR_SIZE - 7 ? c - (QR_SIZE - 7) : c;
    return (
      lr === 0 || lr === 6 || lc === 0 || lc === 6 ||
      (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4)
    );
  };

  for (let r = 0; r < QR_SIZE; r++) {
    for (let c = 0; c < QR_SIZE; c++) {
      if (inFinder(r, c)) {
        if (isFinderOn(r, c)) cells.push([r, c]);
        continue;
      }
      if (
        (r === 7 && (c <= 7 || c >= QR_SIZE - 8)) ||
        (c === 7 && (r <= 7 || r >= QR_SIZE - 8)) ||
        (r === QR_SIZE - 8 && c <= 7) ||
        (c === QR_SIZE - 8 && r <= 7)
      ) {
        continue;
      }
      if (r === 6 || c === 6) {
        if ((r + c) % 2 === 0) cells.push([r, c]);
        continue;
      }
      const hash = (((r * 37 + c * 53 + salt) ^ (r * c * 17 + (salt % 97))) & 0x7fffffff) % 11;
      if (hash < 5) cells.push([r, c]);
    }
  }
  return cells;
}

export function QrMatrixSvg({
  seed,
  className = "size-52 sm:size-56",
  ariaLabel,
}: {
  seed?: string;
  className?: string;
  ariaLabel: string;
}) {
  const cells = buildQrMatrix(seed);
  return (
    <svg viewBox={`0 0 ${QR_SIZE} ${QR_SIZE}`} className={className} role="img" aria-label={ariaLabel}>
      <rect width={QR_SIZE} height={QR_SIZE} fill="#ffffff" />
      <g fill="#2a1912">
        {cells.map(([r, c]) => (
          <rect key={`${r}-${c}`} x={c} y={r} width={0.92} height={0.92} rx={0.1} />
        ))}
      </g>
    </svg>
  );
}

export function renderQrPng(seed?: string): Promise<Blob | null> {
  const cells = buildQrMatrix(seed);
  const scale = 20;
  const pad = 40;
  const size = QR_SIZE * scale + pad * 2;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.resolve(null);

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#2a1912";
  for (const [r, c] of cells) {
    ctx.fillRect(pad + c * scale, pad + r * scale, scale * 0.92, scale * 0.92);
  }
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}
