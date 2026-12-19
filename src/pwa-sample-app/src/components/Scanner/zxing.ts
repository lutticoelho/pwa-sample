import { formatToLabel, prepareZXingModule, readBarcodes } from 'zxing-wasm/reader';
import wasmURL from 'zxing-wasm/reader/zxing_reader.wasm?url';

// Keep the decoder on this origin so Workbox can serve it without a network.
prepareZXingModule({ overrides: { locateFile: () => wasmURL } });

export async function decode(pixels: ImageData) {
  const [code] = await readBarcodes(pixels, {
    formats: [
      'QRCode',
      'DataMatrix',
      'PDF417',
      'EAN13',
      'EAN8',
      'UPCA',
      'UPCE',
      'Code39',
      'Code128',
      'ITF',
    ],
    maxNumberOfSymbols: 1,
    textMode: 'Plain',
  });
  if (!code?.isValid) return null;
  const format =
    code.symbology === 'QRCode' || code.symbology === 'Code39' ? code.symbology : code.format;
  // ZXing expands UPC-E into a GTIN and keeps the printed digits in extra.
  const original = format === 'UPCE' && code.extra && JSON.parse(code.extra).UPCE;
  return {
    text: original || code.text,
    format: formatToLabel(format) || format,
    engine: 'ZXing WebAssembly',
  };
}
