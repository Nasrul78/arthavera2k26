/**
 * EMVCo Merchant-Presented QR Code (QRIS) utilities.
 *
 * Converts a static Indonesian QRIS payload (Tag 01 = "11", no Tag 54)
 * into a dynamic-amount QRIS payload (Tag 01 = "12", Tag 54 = integer IDR amount)
 * and recalculates Tag 63 (CRC-16/CCITT-FALSE, poly 0x1021, init 0xFFFF).
 */

export type EmvTlvNode = {
  tag: string;
  value: string;
};

/** Compute EMVCo CRC-16/CCITT-FALSE (4 uppercase hex chars). */
export function crc16CcittFalse(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= (input.charCodeAt(i) & 0xff) << 8;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/** Parse top-level EMVCo TLV data objects from a QRIS string. */
export function parseEmvTlv(payload: string): EmvTlvNode[] {
  const nodes: EmvTlvNode[] = [];
  let idx = 0;

  while (idx < payload.length) {
    if (idx + 4 > payload.length) {
      throw new Error("Format TLV QRIS tidak valid (header tag terpotong).");
    }
    const tag = payload.slice(idx, idx + 2);
    const lenStr = payload.slice(idx + 2, idx + 4);
    if (!/^\d{2}$/.test(lenStr)) {
      throw new Error(`Panjang tag QRIS "${tag}" tidak valid: "${lenStr}".`);
    }
    const len = Number(lenStr);
    if (idx + 4 + len > payload.length) {
      throw new Error(`Nilai tag QRIS "${tag}" melebihi panjang payload.`);
    }
    const value = payload.slice(idx + 4, idx + 4 + len);
    nodes.push({ tag, value });
    idx += 4 + len;
  }

  return nodes;
}

/** Verify the trailing Tag 63 CRC-16 checksum of a QRIS string. */
export function verifyQrisCrc(payload: string): boolean {
  if (payload.length < 8) return false;
  try {
    const nodes = parseEmvTlv(payload);
    const last = nodes[nodes.length - 1];
    if (!last || last.tag !== "63" || last.value.length !== 4) return false;
    const expected = crc16CcittFalse(payload.slice(0, -4));
    return expected === last.value.toUpperCase();
  } catch {
    return false;
  }
}

function encodeTlv(tag: string, value: string): string {
  if (value.length > 99) {
    throw new Error(`Nilai tag QRIS "${tag}" melebihi batas 99 karakter.`);
  }
  return `${tag}${String(value.length).padStart(2, "0")}${value}`;
}

/**
 * Inject a dynamic IDR transaction nominal (Tag 54) into a static QRIS payload
 * and recompute its Tag 63 CRC-16 checksum.
 */
export function buildDynamicQrisPayload(
  staticPayload: string,
  amountIdr: number,
): string {
  const trimmed = staticPayload.trim();
  const roundedAmount = Math.round(amountIdr);

  if (!Number.isFinite(roundedAmount) || roundedAmount <= 0) {
    return trimmed;
  }

  const parsed = parseEmvTlv(trimmed);
  const amountTag: EmvTlvNode = {
    tag: "54",
    value: String(roundedAmount),
  };

  const nextNodes: EmvTlvNode[] = [];
  let insertedAmount = false;
  let sawPointOfInitiation = false;

  for (const node of parsed) {
    if (node.tag === "54" || node.tag === "63") {
      continue;
    }

    if (node.tag === "01") {
      sawPointOfInitiation = true;
      nextNodes.push({ tag: "01", value: "12" });
      continue;
    }

    if (!insertedAmount && Number(node.tag) > 54) {
      nextNodes.push(amountTag);
      insertedAmount = true;
    }

    nextNodes.push(node);

    if (node.tag === "53" && !insertedAmount) {
      nextNodes.push(amountTag);
      insertedAmount = true;
    }
  }

  if (!sawPointOfInitiation) {
    const insertIdx = nextNodes[0]?.tag === "00" ? 1 : 0;
    nextNodes.splice(insertIdx, 0, { tag: "01", value: "12" });
  }

  if (!insertedAmount) {
    nextNodes.push(amountTag);
  }

  const bodyWithCrcPrefix =
    nextNodes.map((n) => encodeTlv(n.tag, n.value)).join("") + "6304";
  const crc = crc16CcittFalse(bodyWithCrcPrefix);
  return `${bodyWithCrcPrefix}${crc}`;
}
