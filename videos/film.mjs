/**
 * Films the page's own scene, frame by frame, so nothing depends on how fast this machine is.
 *
 *   (cd site && npm run build) && node videos/film.mjs out.mp4          2x, 60 frames a second
 *   node videos/film.mjs out.png --at 3 [--dark]                        one still
 */
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { once } from "node:events";
import { extname, resolve } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
const [out, ...flags] = process.argv.slice(2);
const at = flags.includes("--at") ? Number(flags[flags.indexOf("--at") + 1]) : null;
const FPS = 60;

const dist = resolve(import.meta.dirname, "../site/dist");
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml" };
const server = createServer(async ({ url }, response) => {
  const path = url === "/" ? "/index.html" : new URL(url, "http://x").pathname;
  const body = await readFile(dist + path).catch(() => null);
  response.writeHead(body ? 200 : 404, { "content-type": types[extname(path)] ?? "application/octet-stream" }).end(body);
}).listen(0, "127.0.0.1");
await once(server, "listening");

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1600, height: 1000 },
  deviceScaleFactor: 2,
  colorScheme: flags.includes("--dark") ? "dark" : "light",
  reducedMotion: "reduce", // the page leaves the clock to us
});
await page.goto(`http://127.0.0.1:${server.address().port}/`);
// The pair alone, in 16:9, both devices whole.
await page.addStyleTag({ content: ".mac { --fit: 560px !important; left: calc(50% - 280px) !important; } .phone { --fit: 290px !important; } .pair { position: fixed; z-index: 9; inset: 0 auto auto 0; width: 1280px; height: 720px !important; padding: 8px; background: var(--ground); }" });
const clip = { x: 0, y: 0, width: 1280, height: 720 };
const shoot = (t, options) => page.evaluate((t) => scene.seek(t), t).then(() => page.screenshot({ clip, ...options }));

if (at !== null) await shoot(at, { path: out });
else {
  const length = await page.evaluate(() => scene.length);
  const encoder = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-r", String(FPS), "-i", "-",
    "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-crf", "16", "-preset", "medium",
    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", out],
  { stdio: ["pipe", "inherit", "inherit"] });
  for (let i = 0; i < length * FPS; i += 1) {
    if (!encoder.stdin.write(await shoot(i / FPS, { type: "jpeg", quality: 97 }))) await once(encoder.stdin, "drain");
  }
  encoder.stdin.end();
  await once(encoder, "close");
}
await browser.close();
server.close();
