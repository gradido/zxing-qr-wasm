/**
 * Reads QR codes. One reader, one picture at a time.
 *
 * `read` and `detect` throw a `WebAssembly.RuntimeError` where the module gave up on a picture; the
 * reader is good for the next one.
 */
export class QrReader {
  constructor(module: WebAssembly.Module)

  /** Fetches and compiles the module, as it lies beside the page (`zxing_qr.wasm`). */
  static fetch(url: string | URL): Promise<QrReader>

  /** The text of a QR code in RGBA pixels, as `ImageData` holds them. */
  read(image: Pick<ImageData, 'data' | 'width' | 'height'>): string | undefined

  /**
   * As the browser's own `BarcodeDetector`: a video, an image or a canvas, at its full size. No
   * more than one code, and nothing of it but its text.
   */
  detect(
    source: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement | ImageBitmap,
  ): Promise<{ rawValue: string }[]>
}
