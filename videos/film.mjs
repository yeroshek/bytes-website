/**
 * Films a scene of the built page, frame by frame, so nothing depends on how fast this machine is.
 *
 *   (cd site && npm run build) && node videos/film.mjs main out.mp4     1440p, 60 frames a second
 *   node videos/film.mjs main out.png --at 3                            one still
 *   … --dark --fps 30
 *   node videos/film.mjs main site/public/card.jpg --at 8 --card        the picture a shared link shows
 *
 * Several pages film a stretch each, side by side; a frame like the one before it is not taken again.
 */
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { availableParallelism } from "node:os";
import { once } from "node:events";
import { extname, resolve } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
const [name, out, ...flags] = process.argv.slice(2);
const flag = (key) => (flags.includes(key) ? Number(flags[flags.indexOf(key) + 1]) : null);
const at = flag("--at");
const FPS = flag("--fps") ?? 60;

const dist = resolve(import.meta.dirname, "../site/dist");
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml" };
const server = createServer(async ({ url }, response) => {
  const path = url === "/" ? "/index.html" : new URL(url, "http://x").pathname;
  const body = await readFile(dist + path).catch(() => null);
  response.writeHead(body ? 200 : 404, { "content-type": types[extname(path)] ?? "application/octet-stream" }).end(body);
}).listen(0, "127.0.0.1");
await once(server, "listening");

const browser = await chromium.launch();
const card = flags.includes("--card");
const [width, height] = card ? [1200, 630] : [1280, 720];
const open = async () => {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: card ? 1 : 2,
    colorScheme: flags.includes("--dark") ? "dark" : "light",
    reducedMotion: "reduce", // the page leaves the clock to us
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  // The page's photos wait to be scrolled to; a film needs them from the start.
  await page.evaluate(() => Promise.all([...document.images].map((img) => ((img.loading = "eager"), img.decode()))));
  // The scene alone, filling 16:9, its window whole.
  await page.evaluate(([name, height, card]) => {
    const [title, line] = ["h1", ".words > p"].map((each) => document.querySelector(each));
    const scene = document.querySelector(`[data-scene="${name}"]`);
    document.body.replaceChildren(scene);
    document.body.style.cssText = "max-width:none;padding:0";
    scene.style.cssText = `height:${height}px;padding:${scene.matches(".both") ? 8 : 0}px;grid-template-columns:minmax(0,1fr) 344px`;
    scene.querySelectorAll(".side").forEach((side) => {
      const [w, h] = ["--w", "--h"].map((key) => Number(side.style.getPropertyValue(key)));
      const mac = side.querySelector(".mac");
      side.style.background = "var(--primary)";
      const fit = side.querySelector(".fit");
      const room = height - (mac ? 150 : 72);
      fit.style.setProperty("--fit", `${Math.min(side.clientWidth - (mac ? 72 : 48), (room * w) / h, w * 1.35)}px`);
      fit.style.marginBlock = "0";
    });
    if (!card) return;
    // The words on the left, and the Mac's window running off the right.
    document.body.append(title, line);
    document.body.style.background = "var(--surface)";
    title.style.cssText = "position:absolute;left:56px;top:52px;font-size:60px";
    title.querySelector(".name").style.cssText = "display:block;margin:20px 0 0;font-size:176px";
    line.style.cssText = "position:absolute;left:56px;bottom:52px;width:440px;font-size:34px;font-weight:500;line-height:1.25;letter-spacing:-.015em";
    scene.style.cssText = `height:${height}px;border-radius:0;grid-template-columns:100%`;
    const [mac, phone] = scene.querySelectorAll(".side");
    phone.remove();
    mac.style.cssText += "margin-left:540px;width:1064px;border-radius:0";
    mac.querySelector(".fit").style.cssText = "--fit:960px;margin:52px 0 0";
  }, [name, height, card]);
  return page;
};
const seek = (page, t) => page.evaluate(([name, t]) => {
  scenes[name].seek(t);
  return document.body.innerHTML;
}, [name, t]);
/** Through everything before `t`: a click lands where the ones before it left the pointer. */
const reach = async (page, t) => {
  for (let past = 0; past < t; past += 0.1) await seek(page, past);
};

if (at !== null) {
  const page = await open();
  await reach(page, at);
  await seek(page, at);
  await page.screenshot({ path: out, ...(out.endsWith(".jpg") && { quality: 90 }) });
} else {
  const first = await open();
  const frames = Math.round((await first.evaluate((name) => scenes[name].length, name)) * FPS);
  const crew = Math.max(1, Math.min(4, availableParallelism()));
  const stretch = Math.ceil(frames / crew);
  const film = async (page, from) => {
    await reach(page, from / FPS);
    const shots = [];
    let was;
    for (let i = from; i < Math.min(from + stretch, frames); i += 1) {
      const now = await seek(page, i / FPS);
      shots.push(now === was ? shots.at(-1) : await page.screenshot({ type: "jpeg", quality: 95 }));
      was = now;
    }
    return shots;
  };
  const pages = [first, ...(await Promise.all(Array.from({ length: crew - 1 }, open)))];
  const reels = await Promise.all(pages.map((page, i) => film(page, i * stretch)));
  const encoder = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-r", String(FPS), "-i", "-",
    "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-crf", "17", "-preset", "fast",
    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", out],
  { stdio: ["pipe", "inherit", "inherit"] });
  for (const shot of reels.flat()) if (!encoder.stdin.write(shot)) await once(encoder.stdin, "drain");
  encoder.stdin.end();
  await once(encoder, "close");
}
await browser.close();
server.close();
