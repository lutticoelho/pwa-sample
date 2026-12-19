// Reuse one detector across frames. The local reader is optional.
export async function createScanner(fallback) {
  const labels = {
    qr_code: 'QR Code', data_matrix: 'Data Matrix', pdf417: 'PDF417',
    ean_8: 'EAN-8', ean_13: 'EAN-13', upc_a: 'UPC-A', upc_e: 'UPC-E',
    code_39: 'Code 39', code_128: 'Code 128', itf: 'ITF'
  };
  // UPC-A and EAN-13 with a leading zero have identical bars.
  function normalize(code) {
    if (code?.format === 'EAN-13' && /^0[0-9]{12}$/.test(code.text)) {
      return { ...code, format: 'UPC-A', text: code.text.slice(1) };
    }
    return code;
  }

  let detector;
  const Detector = window.BarcodeDetector;
  if (Detector) {
    try {
      const supported = await Detector.getSupportedFormats();
      const formats = supported.filter(name => name in labels);
      if (formats.length) detector = new Detector({ formats });
    } catch (error) {
      if (!fallback) throw error;
    }
  }
  if (!detector && !fallback) throw new Error('No supported detector');

  return async source => {
    if (detector) {
      try {
        const [result] = await detector.detect(source);
        if (result) {
          return normalize({
            text: result.rawValue,
            format: labels[result.format] || result.format,
            engine: 'BarcodeDetector'
          });
        }
      } catch (error) {
        if (!fallback) throw error;
        detector = null;
      }
    }
    return fallback ? normalize(await fallback(source)) : null;
  };
}
