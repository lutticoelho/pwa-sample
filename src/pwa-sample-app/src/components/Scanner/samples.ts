import qr from './samples/qrcode.png';
import ean13 from './samples/ean13.png';
import ean8 from './samples/ean8.png';
import upca from './samples/upca.png';
import upce from './samples/upce.png';
import code128 from './samples/code128.png';
import code39 from './samples/code39.png';
import itf from './samples/interleaved2of5.png';
import matrix from './samples/datamatrix.png';
import pdf417 from './samples/pdf417.png';

export const samples = [
  ['QR Code', qr],
  ['EAN-13', ean13],
  ['EAN-8', ean8],
  ['UPC-A', upca],
  ['UPC-E', upce],
  ['Code 128', code128],
  ['Code 39', code39],
  ['ITF', itf],
  ['Data Matrix', matrix],
  ['PDF417', pdf417],
] as const;
