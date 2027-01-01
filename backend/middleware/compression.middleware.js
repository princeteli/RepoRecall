import zlib from "zlib";

const MIN_COMPRESS_BYTES = 1024;

/**
 * Compress JSON/text API responses using Brotli (preferred) or Gzip.
 */
export const brotliCompression = (req, res, next) => {
  const acceptEncoding = String(req.headers["accept-encoding"] || "");
  const useBrotli = /\bbr\b/i.test(acceptEncoding);
  const useGzip = !useBrotli && /\bgzip\b/i.test(acceptEncoding);

  if (!useBrotli && !useGzip) {
    return next();
  }

  const originalJson = res.json.bind(res);
  res.json = (body) => {
    const jsonString = JSON.stringify(body);
    if (Buffer.byteLength(jsonString, "utf8") < MIN_COMPRESS_BYTES) {
      return originalJson(body);
    }

    const buffer = Buffer.from(jsonString, "utf8");
    const compressed = useBrotli
      ? zlib.brotliCompressSync(buffer, {
          params: {
            [zlib.constants.BROTLI_PARAM_QUALITY]: 4,
          },
        })
      : zlib.gzipSync(buffer);

    res.setHeader("Content-Encoding", useBrotli ? "br" : "gzip");
    res.setHeader("Vary", "Accept-Encoding");
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.removeHeader("Content-Length");
    return res.send(compressed);
  };

  return next();
};
