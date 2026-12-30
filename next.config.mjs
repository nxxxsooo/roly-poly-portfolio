import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));

const config = {
  outputFileTracingRoot: root,
  trailingSlash: false,
  images: {
    formats: ["image/avif", "image/webp"],
  },
};

export default config;
