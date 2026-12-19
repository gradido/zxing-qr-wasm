/** Reads QR codes. One reader, one picture at a time. */
export class QrReader {
  #module
  #exports
  #context

  /** @param {WebAssembly.Module} module */
  constructor(module) {
    this.#module = module
  }

  /** Fetches and compiles the module, as it lies beside the page (`zxing_qr.wasm`). */
  static async fetch(url) {
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error(`${url}: ${response.status}`)
    }
    // not `compileStreaming`: it refuses a server that does not know the type of a .wasm
    return new QrReader(await WebAssembly.compile(await response.arrayBuffer()))
  }

  /** The text of a QR code in RGBA pixels, as `ImageData` holds them. */
  read({ data, width, height }) {
    this.#exports ??= instantiate(this.#module)
    const { memory, image, scan, payload } = this.#exports
    try {
      const pixels = image(width, height)
      if (!pixels) {
        throw new RangeError(`no memory for ${width} x ${height} pixels`)
      }
      // a new view each time: the memory may have grown, which detaches the old one
      new Uint8Array(memory.buffer, pixels, data.length).set(data)
      const length = scan()
      return length < 0
        ? undefined
        : new TextDecoder().decode(new Uint8Array(memory.buffer, payload(), length))
    } catch (error) {
      // a trap leaves the memory as it was in the middle of something: the next picture starts anew
      this.#exports = undefined
      throw error
    }
  }

  /** As the browser's own `BarcodeDetector`: a video, an image or a canvas, at its full size. */
  async detect(source) {
    const width = source.videoWidth ?? source.naturalWidth ?? source.width
    const height = source.videoHeight ?? source.naturalHeight ?? source.height
    if (!width || !height) {
      return []
    }
    // an element: Safari has no `OffscreenCanvas` for a 2d context before 16.4
    this.#context ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const { canvas } = this.#context
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    this.#context.drawImage(source, 0, 0, width, height)
    const rawValue = this.read(this.#context.getImageData(0, 0, width, height))
    return rawValue === undefined ? [] : [{ rawValue }]
  }
}

function instantiate(module) {
  const { exports } = new WebAssembly.Instance(module)
  exports._initialize()
  return exports
}
