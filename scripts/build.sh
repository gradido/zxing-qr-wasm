#!/bin/sh
# Builds the reader:
#
#   scripts/build.sh
#       -> dist/{zxing_qr.wasm, THIRD_PARTY_LICENSES.txt}
#
# It needs zig 0.15.2, as `zig` on the path or named in $ZIG, and the submodule zxing-cpp.
set -eu

root=$(cd "$(dirname "$0")/.." && pwd)
zig=${ZIG:-zig}
build="$root/build"
dist="$root/dist"

[ "$($zig version)" = 0.15.2 ] || { echo "zig 0.15.2 is needed, this is $($zig version)" >&2; exit 1; }
[ -d "$root/zxing-cpp/core/src" ] || { echo "run: git submodule update --init" >&2; exit 1; }

# a copy: the submodule stays as it is released
rm -rf "$build" "$dist"
mkdir -p "$build" "$dist"
cp -R "$root/zxing-cpp/core/src" "$build/src"
patch -s -d "$build" -p1 < "$root/patches/no-exceptions.patch"

cd "$build/src"
$zig c++ -target wasm32-wasi -mexec-model=reactor -std=c++20 -Oz -flto -s \
    -DNDEBUG -DZXING_INTERNAL -I"$root/src" -I. -o "$dist/zxing_qr.wasm" "$root/src/zxing_qr.cpp" \
    Barcode.cpp BarcodeFormat.cpp BinaryBitmap.cpp BitArray.cpp BitMatrix.cpp BitSource.cpp \
    CharacterSet.cpp ConcentricFinder.cpp Content.cpp ECI.cpp Error.cpp \
    GlobalHistogramBinarizer.cpp GridSampler.cpp GTIN.cpp HRI.cpp HybridBinarizer.cpp JSON.cpp \
    LocalGrid.cpp MultiFormatReader.cpp PerspectiveTransform.cpp ReadBarcode.cpp ReedSolomon.cpp \
    ResultPoint.cpp TextDecoder.cpp Utf.cpp WhiteRectDetector.cpp \
    qrcode/QRBitMatrixParser.cpp qrcode/QRCodecMode.cpp qrcode/QRDataBlock.cpp \
    qrcode/QRDecoder.cpp qrcode/QRDetector.cpp qrcode/QRErrorCorrectionLevel.cpp \
    qrcode/QRFormatInformation.cpp qrcode/QRReader.cpp qrcode/QRVersion.cpp

# what is linked in: ZXing, and from zig the C++ and the C library
lib=$($zig env | sed -n 's/.*\.lib_dir = "\(.*\)".*/\1/p')
cd "$lib"
for licence in "$root/zxing-cpp/LICENSE" libcxx/LICENSE.TXT libcxxabi/LICENSE.TXT \
    libc/wasi/LICENSE libc/wasi/LICENSE-MIT libc/musl/COPYRIGHT; do
    printf '\n==== %s ====\n\n' "${licence#"$root/"}"
    cat "$licence"
done > "$dist/THIRD_PARTY_LICENSES.txt"

echo "dist/zxing_qr.wasm: $(wc -c < "$dist/zxing_qr.wasm") bytes," \
    "$(gzip -9c "$dist/zxing_qr.wasm" | wc -c) compressed"
