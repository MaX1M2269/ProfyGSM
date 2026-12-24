import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";

/**
 * What the page may load and run. Everything it needs is its own, so nearly every line says 'self'.
 *   'wasm-unsafe-eval'  the decoder of the 3D models is WebAssembly. This allows that, and no eval()
 *   blob:               three.js hands the pictures inside a model to the browser that way
 *   data:               the blurred previews of photos
 *   'unsafe-inline'     for scripts only until the build is finished: scripts/csp.mjs then puts the hashes
 *                       of the page's own inline scripts in its place. For styles it stays, because React
 *                       writes positions into style attributes
 * React needs eval() for its error messages in development, and the dev server a socket. Neither is in a build.
 */
const policy = {
  "default-src": ["'self'"],
  "script-src": ["'self'", "'unsafe-inline'", "'wasm-unsafe-eval'", ...(dev ? ["'unsafe-eval'"] : [])],
  "style-src": ["'self'", "'unsafe-inline'"],
  "img-src": ["'self'", "data:", "blob:"],
  "font-src": ["'self'"],
  "media-src": ["'self'"],
  "connect-src": ["'self'", "blob:", ...(dev ? ["ws:"] : [])],
  "worker-src": ["'none'"],
  "frame-src": ["'none'"],
  "object-src": ["'none'"],
  "base-uri": ["'none'"],
  "form-action": ["'none'"],
  "frame-ancestors": ["'none'"],
};

const security = [
  { key: "Content-Security-Policy", value: Object.entries(policy).map(([name, sources]) => `${name} ${sources.join(" ")}`).join("; ") },
  // Two years. Without includeSubDomains and preload: those also bind whatever else runs under the shop's domain.
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    // The one thing the page uses is the clipboard, to copy the phone number.
    value: ["accelerometer", "camera", "display-capture", "geolocation", "gyroscope", "magnetometer", "microphone", "midi", "payment", "publickey-credentials-get", "screen-wake-lock", "usb", "xr-spatial-tracking"].map((name) => `${name}=()`).concat("clipboard-write=(self)").join(", "),
  },
];

const config: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75],
    // The hero picture carries ?v=<hash>, so replacing the file shows at once.
    localPatterns: [{ pathname: "/images/**" }],
  },
  headers: async () => [
    { source: "/:path*", headers: security },
    // Model, clip, map and picture addresses change with their content (?v=<hash>), so a copy can be kept for good.
    ...["/models/:path*", "/videos/:path*", "/map/:path*", "/images/teardown/:path*", "/images/reparam/:path*"].map((source) => ({
      source,
      headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
    })),
  ],
  poweredByHeader: false,
};

export default config;
