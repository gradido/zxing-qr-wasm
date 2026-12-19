# zxing-qr-wasm

Reads QR codes in the browser: [zxing-cpp](https://github.com/zxing-cpp/zxing-cpp) as WebAssembly,
built for QR codes alone. For browsers without a `BarcodeDetector` of their own (Safari, Firefox).

| | bytes | gzip |
| --- | --- | --- |
| `zxing_reader.wasm` of zxing-wasm 3.1.3 | 1,093,289 | 458,856 |
| `zxing_qr.wasm` | 222,622 | 87,244 |

First user: the wallet of [gradido](https://github.com/gradido/gradido).

## Use

```js
import { QrReader } from 'zxing-qr-wasm'
import wasmUrl from 'zxing-qr-wasm/zxing_qr.wasm?url' // Vite

const reader = await QrReader.fetch(wasmUrl)
const [code] = await reader.detect(video) // as BarcodeDetector.detect
console.log(code?.rawValue)
```

The package hangs at the [releases](https://github.com/gradido/zxing-qr-wasm/releases), and is
installed by its address.

## What it does not do

- Other barcodes.
- More than one code in a picture, or where in the picture it is.
- Text in a character set other than ASCII, Latin-1 and UTF-8. The tables for Shift-JIS, GB 18030,
  Big5 and the like take more room than the whole rest; a code that needs one is not read.

## Build

```sh
git submodule update --init
scripts/build.sh      # needs zig 0.15.2
npm ci && npm test
```

Zig has no C++ exceptions for WebAssembly, and ZXing throws where the content of a QR code makes
no sense. `patches/no-exceptions.patch` sets a flag there instead. The tests hold a code for each
of these places.

### A new version of ZXing

Check out its tag in `zxing-cpp`, then build. Where the patch does not fit any more, carry it over;
where ZXing got a new `throw` in `core/src/qrcode` or `core/src/BitSource.cpp`, patch it as well and
add a code to the tests.

### A release

Merge a pull request whose title says "release" and that raises `version` in `package.json`.
`.github/workflows/prebuild.yml` does the rest.

## Licence

Apache-2.0, as ZXing. `dist/THIRD_PARTY_LICENSES.txt` lists what is linked in.
