// What CMake would write from zxing-cpp/core/Version.h.in: a reader of QR codes and nothing else.
#pragma once

#define ZXING_READERS

#define ZXING_ENABLE_1D 0
#define ZXING_ENABLE_AZTEC 0
#define ZXING_ENABLE_DATAMATRIX 0
#define ZXING_ENABLE_MAXICODE 0
#define ZXING_ENABLE_PDF417 0
#define ZXING_ENABLE_QRCODE 1
// 100 KB of tables for Shift-JIS, GB 18030, Big5, ...; ASCII, Latin-1 and UTF-8 need none
#define ZXING_ENABLE_UNICODE 0
