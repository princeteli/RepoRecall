import fs from "fs";
import path from "path";
import zlib from "zlib";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

/**
 * Pre-compress built JS, CSS, HTML, and SVG assets into .br (Brotli) files.
 */
const brotliAssetsPlugin = () => ({
  name: "brotli-assets",
  closeBundle() {
    const distDir = path.resolve("dist");
    if (!fs.existsSync(distDir)) return;

    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(fullPath);
        } else if (/\.(js|css|html|svg)$/i.test(entry.name)) {
          const raw = fs.readFileSync(fullPath);
          if (raw.length < 1024) continue;
          const compressed = zlib.brotliCompressSync(raw, {
            params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 },
          });
          fs.writeFileSync(`${fullPath}.br`, compressed);
        }
      }
    };

    walk(distDir);
  },
});

export default defineConfig({
  plugins: [react(), tailwindcss(), brotliAssetsPlugin()],
});
