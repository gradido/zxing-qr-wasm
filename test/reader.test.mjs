import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import QRCode from 'qrcode'
import ByteData from 'qrcode/lib/core/byte-data.js'
import sharp from 'sharp'
import { QrReader } from '../js/index.js'

const SAMPLES = fileURLToPath(new URL('../zxing-cpp/test/samples/', import.meta.url))
const WASM = new URL('../dist/zxing_qr.wasm', import.meta.url)

let reader
before(async () => {
  reader = new QrReader(await WebAssembly.compile(readFileSync(WASM)))
})

async function pixels(file, angle = 0) {
  const { data, info } = await sharp(file)
    .rotate(angle)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  return { data, width: info.width, height: info.height }
}

/** ZXing's own pictures, each with the text it holds where one is written down. */
const samples = readdirSync(SAMPLES, { recursive: true })
  .filter((file) => /\.(png|jpg|webp)$/.test(file))
  .map((file) => {
    const text = `${SAMPLES}${file.replace(/\.\w+$/, '.txt')}`
    return {
      file: `${SAMPLES}${file}`,
      folder: file.split('/')[0],
      text: existsSync(text) ? readFileSync(text, 'utf8') : undefined,
    }
  })

// in Shift-JIS and the like, for which the build has no table
const UNREAD = [
  ...['10', '17', '18', '19', '20', '21', '26', '27', '29'].map((name) => `qrcode-1/${name}.`),
  ...['24', '31', '33'].map((name) => `qrcode-2/${name}.`),
]
test("ZXing's QR codes are read, but for those that need a table", async () => {
  const codes = samples.filter(({ folder, text }) => folder.startsWith('qrcode-') && text)
  assert.ok(codes.length > 50)
  for (const { file, text } of codes) {
    const expected = UNREAD.some((name) => file.includes(name)) ? undefined : text
    assert.equal(reader.read(await pixels(file)), expected, file)
  }
})

test('no picture makes the module give up, whatever is on it and however it is held', async () => {
  for (const { file } of samples) {
    for (const angle of [0, 90, 180, 270]) {
      const image = await pixels(file, angle)
      assert.doesNotThrow(() => reader.read(image), `${file}, turned by ${angle}`)
    }
  }
})

/** A QR code that holds these bits, whatever they mean, with the right error correction. */
async function codeOf(bits) {
  const { write } = ByteData.prototype
  ByteData.prototype.write = (buffer) => {
    buffer.buffer.length = 0
    buffer.length = 0
    for (const bit of bits.replaceAll(' ', '')) {
      buffer.put(Number(bit), 1)
    }
  }
  try {
    return await pixels(await QRCode.toBuffer([{ data: 'x', mode: 'byte' }], { version: 2 }))
  } finally {
    ByteData.prototype.write = write
  }
}

// Each is a place where ZXing throws and patches/no-exceptions.patch does not.
for (const [name, bits] of [
  ['three digits that are 1023', '0001 0000000011 1111111111'],
  ['two letters beyond the table', '0010 000000010 11111111111'],
  ['half a Japanese character', '1000 00000001 0000000111111'],
  ['a Chinese character beyond the table', '1101 0001 00000001 1111111111111'],
  ['more bytes than there are', '0100 11111111 01000001'],
]) {
  test(`a code of ${name} is none`, async () => {
    assert.equal(reader.read(await codeOf(bits)), undefined)
  })
}

test('a code of plain bits is one, so the five above are read as far as their bits', async () => {
  assert.equal(await codeOf('0010 000000010 00111001101').then((code) => reader.read(code)), 'AB')
})

test('UTF-8 needs no table', async () => {
  const text = 'https://gradido.net/für/Zoë'
  assert.equal(reader.read(await pixels(await QRCode.toBuffer(text))), text)
})

test('after a picture the module gave up on, the next one is read', async () => {
  const image = await pixels(await QRCode.toBuffer('https://gradido.net'))
  assert.throws(() => reader.read({ data: new Uint8Array(0), width: 70_000, height: 1 }))
  assert.equal(reader.read(image), 'https://gradido.net')
})
