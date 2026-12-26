/**
 * The notes on the page, drawn by Bytes' own editor: plays a scene in it, headless, on a Mac's page and an
 * iPhone's, and keeps what it drew.
 *
 *   node videos/notes.mjs            needs the Bytes checkout beside this one, or BYTES_CHECKOUT=…
 *
 * Writes site/src/scene/note.json (the lines, and which show when) and note.css (the editor's rules those
 * lines use). Only markup and styles: none of the editor's code reaches the site.
 */

import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const checkout = process.env.BYTES_CHECKOUT ?? resolve(root, "../Bytes");
const { build } = createRequire(`${checkout}/package.json`)("esbuild");
const { chromium } = createRequire(import.meta.url)("playwright");

const NOTE = `# Today

- [x] Morning run
- [ ] Send Ana the draft
- [ ] Book train to Valencia
- [ ] Read 20 pages

Lunch with Marc. He swears by paper notebooks: nothing to migrate, nothing to sync. Add it to [[On keeping notes]].
`;

/** What happens, in seconds. `sync` is when the other device shows it. */
const SCENE = [
  { at: 1.4, on: "mac", key: "Enter", after: "Read 20 pages" },
  { at: 1.7, on: "mac", type: "Buy coffee beans", sync: 4.1 },
  { at: 5.6, on: "phone", tick: "Send Ana the draft", sync: 6.3 },
  { at: 7.8, on: "mac", type: " He has a point.", after: "[[On keeping notes]].", sync: 10.3 },
];
const LENGTH = 13;

const FEATURES = {
  editing: "editing", headings: "headings", emphasis: "emphasis", lists: "lists", links: "links",
  folds: "folds", tasks: "tasks", taskNotes: "task-notes", scopes: "scopes", rows: "rows",
  selection: "selection",
};
const editor = await build({
  stdin: {
    contents: `
      import { createEditor } from "./src/editor.js";
      ${Object.entries(FEATURES).map(([name, file]) => `import { ${name} } from "./src/features/${file}.js";`).join("\n")}
      window.start = (platform) => {
        window.ed = createEditor({ parent: document.body, platform, features: [${Object.keys(FEATURES)}] });
      };`,
    resolveDir: `${checkout}/packages/editor`,
  },
  bundle: true, write: false, format: "iife",
});

const browser = await chromium.launch();
const open = async (platform, options) => {
  const page = await browser.newPage(options);
  await page.setContent("<!doctype html><body style='margin:40px'>");
  await page.addScriptTag({ content: editor.outputFiles[0].text });
  await page.evaluate(([platform, note]) => { start(platform); ed.load(note); }, [platform, NOTE]);
  return page;
};
const pages = {
  mac: await open("desktop", { viewport: { width: 760, height: 700 } }),
  phone: await open("mobile", { viewport: { width: 402, height: 874 }, isMobile: true, hasTouch: true }),
};

/** The lines as drawn, the caret marked where the selection is. */
const drawn = (page) => page.evaluate(() => {
  const content = document.querySelector(".cm-content");
  const copy = content.cloneNode(true);
  const { anchorNode, anchorOffset } = getSelection();
  if (document.activeElement === content && content.contains(anchorNode)) {
    const path = [];
    for (let node = anchorNode; node !== content; node = node.parentNode) path.unshift([...node.parentNode.childNodes].indexOf(node));
    const at = path.reduce((node, i) => node.childNodes[i], copy);
    const caret = document.createElement("i");
    caret.className = "caret";
    if (at.nodeType === Node.TEXT_NODE) at.splitText(anchorOffset).before(caret);
    else at.insertBefore(caret, at.childNodes[anchorOffset] ?? null);
  }
  copy.querySelectorAll("img.cm-widgetBuffer, span:empty:not([class])").forEach((el) => el.remove());
  copy.querySelectorAll("*").forEach((el) => ["contenteditable", "role", "aria-checked"].forEach((name) => el.removeAttribute(name)));
  copy.querySelectorAll('[style=""]').forEach((el) => el.removeAttribute("style"));
  return [...copy.children].map((line) => line.outerHTML);
});

const lines = [];
const frames = { mac: [], phone: [] };
const keep = async (on, t) => {
  const show = (await drawn(pages[on])).map((html) => {
    if (!lines.includes(html)) lines.push(html);
    return lines.indexOf(html);
  });
  frames[on].push([Number(t.toFixed(3)), show]);
};
await keep("mac", 0);
await keep("phone", 0);

for (const step of SCENE) {
  const page = pages[step.on];
  let t = step.at;
  if (step.after) {
    // The caret at the end of that text, as a click there leaves it.
    const offset = await page.evaluate((after) => ed.text().indexOf(after) + after.length, step.after);
    await page.evaluate(([offset]) => ed.load(ed.text(), { caret: offset }), [offset]);
    await page.locator(".cm-content").focus();
    await keep(step.on, t - 0.35);
  }
  if (step.key) await page.keyboard.press(step.key);
  if (step.tick) {
    await page.locator(".cm-line", { hasText: step.tick }).locator(".bytes-task-box").tap();
  }
  if (step.type) {
    for (const [i, letter] of [...step.type].entries()) {
      await page.keyboard.type(letter);
      // Uneven, as hands are.
      t += letter === " " ? 0.12 : 0.055 + ((i * 7) % 5) * 0.012;
      await keep(step.on, t);
    }
  } else await keep(step.on, t);
  if (step.sync) {
    const other = step.on === "mac" ? "phone" : "mac";
    const text = await page.evaluate(() => ed.text());
    await pages[other].evaluate((text) => ed.update(text), text);
    await keep(other, step.sync);
  }
}

/** The rules the kept lines use, media queries settled as that device settles them. */
const styles = (on) => pages[on].evaluate(([html, scope]) => {
  const holder = document.createElement("div");
  holder.innerHTML = html.join("");
  const used = new Set([...holder.querySelectorAll("*")].flatMap((el) => [...el.classList]));
  const flat = (rules) => [...rules].flatMap((rule) =>
    rule instanceof CSSMediaRule ? (matchMedia(rule.conditionText).matches ? flat(rule.cssRules) : []) : [rule]);
  const rules = [...document.styleSheets, ...document.adoptedStyleSheets].flatMap((sheet) => flat(sheet.cssRules));
  return rules.flatMap((rule) => {
    if (!(rule instanceof CSSStyleRule)) return [];
    const kept = rule.selectorText.split(/,\s*(?![^(]*\))/).filter((selector) => {
      const names = [...selector.matchAll(/\.([\w-]+)/g)].map(([, name]) => name).filter((name) => /^(bytes|cm)-/.test(name));
      if (/:hover|:focus|cm-focused|::selection|cm-(tooltip|panel|gutter)/.test(selector)) return false;
      return names.length ? names.every((name) => used.has(name)) : /^\.\u037c\w+$/.test(selector) && rule.cssText.includes("--bytes");
    });
    if (!kept.length) return [];
    const own = kept.map((s) => { const rest = s.replace(/\.\u037c\w+/g, "").trim(); return `${scope}${rest ? ` ${rest}` : ""}`; });
    return [`${[...new Set(own)].join(", ")} { ${rule.style.cssText} }`];
  }).join("\n");
}, [lines, `.note-${on}`]);

const css = `/* Written by videos/notes.mjs from Bytes' editor; not edited by hand. */\n${await styles("mac")}\n${await styles("phone")}\n`;
await browser.close();
const out = `${root}/site/src/scene`;
mkdirSync(out, { recursive: true });
writeFileSync(`${out}/note.json`, JSON.stringify({ length: LENGTH, tap: SCENE.filter((s) => s.tick).map((s) => s.at), lines, frames }));
writeFileSync(`${out}/note.css`, css);
console.log(`${lines.length} lines, ${frames.mac.length} + ${frames.phone.length} frames, ${css.length} B of styles`);
