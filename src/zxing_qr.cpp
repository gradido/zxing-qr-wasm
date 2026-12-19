// The three functions the module exports (js/index.js calls them), and what a C++ program needs
// and WebAssembly does not have.
#include "ReadBarcode.h"

#include <cstdint>
#include <cstdlib>
#include <string>

#define EXPORT(name) extern "C" __attribute__((export_name(#name)))

static uint8_t* pixels;
static int imageWidth, imageHeight;
static std::string text;

/** Room for the RGBA pixels of a picture, to be filled before `scan`; null where there is none. */
EXPORT(image) uint8_t* image(int width, int height)
{
	free(pixels);
	imageWidth = width;
	imageHeight = height;
	return pixels = static_cast<uint8_t*>(malloc(size_t(width) * height * 4));
}

/** Looks for a QR code in the picture: the length of its text in bytes, -1 where there is none. */
EXPORT(scan) int scan()
{
	const auto options = ZXing::ReaderOptions().formats(ZXing::BarcodeFormat::QRCode).maxNumberOfSymbols(1);
	const auto codes =
		ZXing::ReadBarcodes(ZXing::ImageView(pixels, imageWidth, imageHeight, ZXing::ImageFormat::RGBA), options);
	// without a text: one in a character set this build has no table for
	text = codes.empty() ? "" : codes.front().text();
	return text.empty() ? -1 : int(text.size());
}

/** The text `scan` found, in UTF-8. */
EXPORT(payload) const char* payload()
{
	return text.data();
}

// Zig has no C++ exceptions for WebAssembly: a throw ends in a trap, which JavaScript sees as a
// `WebAssembly.RuntimeError`. Where ZXing throws while it reads a QR code,
// patches/no-exceptions.patch does it another way.
extern "C" void* __cxa_allocate_exception(size_t size) noexcept
{
	return malloc(size);
}

extern "C" void __cxa_throw(void*, void*, void*)
{
	__builtin_trap();
}

// one thread, which never ends
extern "C" int __cxa_thread_atexit(void (*)(void*), void*, void*)
{
	return 0;
}

// What the C library would ask its host for. There is none: nothing to print to, and the seed of
// a hash table needs no chance. So the module imports nothing.
#define HOST(name) extern "C" int32_t __imported_wasi_snapshot_preview1_##name
constexpr int32_t BAD_FILE_DESCRIPTOR = 8;

HOST(fd_close)(int32_t)
{
	return BAD_FILE_DESCRIPTOR;
}

HOST(fd_seek)(int32_t, int64_t, int32_t, int32_t)
{
	return BAD_FILE_DESCRIPTOR;
}

HOST(fd_write)(int32_t, int32_t, int32_t, int32_t)
{
	return BAD_FILE_DESCRIPTOR;
}

HOST(random_get)(int32_t, int32_t)
{
	return 0;
}
