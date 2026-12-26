import QRCode from 'qrcode';

export interface QrSvgData {
  /** Number of QR modules per side (without quiet zone). */
  size: number;
  /** ViewBox dimension including a 2-module quiet zone on each side. */
  viewBoxSize: number;
  /** Single combined SVG path drawing every dark module. */
  path: string;
}

/**
 * Generates a compact, Satori-safe SVG path for a QR code with a 2-module quiet zone.
 * Avoids `dangerouslySetInnerHTML` so Next.js `ImageResponse` renders crisp vector modules.
 */
export function buildQrSvgData(text: string): QrSvgData {
  const qr = QRCode.create(text, { errorCorrectionLevel: 'M' });
  const size = qr.modules.size;
  const data = qr.modules.data;
  const quiet = 2;

  const segments: string[] = [];
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (data[row * size + col]) {
        segments.push(`M${col + quiet} ${row + quiet}h1v1h-1z`);
      }
    }
  }

  return {
    size,
    viewBoxSize: size + quiet * 2,
    path: segments.join(''),
  };
}
