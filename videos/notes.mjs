/**
 * Plays the scenes of scenes.mjs in Bytes' own editor, headless, and keeps what it drew.
 *
 *   node videos/notes.mjs [scene…]       needs the Bytes checkout beside this one, or BYTES_CHECKOUT=…
 *
 * Writes site/src/scenes/<scene>.json (the lines, which show when, and what the window does) and note.css
 * (the editor's rules any of those lines use). Only markup and styles: none of the editor's code reaches the site.
 */

import { createRequire } from "node:module";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { DAY, SCENES, day } from "./scenes.mjs";

const root = resolve(import.meta.dirname, "..");
const out = `${root}/site/src/scenes`;
const checkout = process.env.BYTES_CHECKOUT ?? resolve(root, "../Bytes");
const { build } = createRequire(`${checkout}/package.json`)("esbuild");
const { chromium } = createRequire(import.meta.url)("playwright");

// As packages/editor/src/main.js orders them, but those that need the app: drags, find.
const FEATURES = {
  editing: "editing", headings: "headings", emphasis: "emphasis", code: "code", quotes: "quotes",
  horizontalRules: "horizontal-rules", lists: "lists", links: "links", tables: "tables", folds: "folds",
  tasks: "tasks", taskNotes: "task-notes", scopes: "scopes", images: "images", rows: "rows", selection: "selection",
  sinkFinished: "sink-finished", review: "review", authorship: "authorship", autocomplete: "autocomplete",
};
const editor = await build({
  stdin: {
    contents: `
      import { createEditor } from "./src/editor.js";
      import { attribute, writeAuthors } from "@bytes/note";
      ${Object.entries(FEATURES).map(([name, file]) => `import { ${name} } from "./src/features/${file}.js";`).join("\n")}
      window.start = (platform, text, agent, past) => {
        window.ed = createEditor({ parent: document.body, platform, features: [${Object.keys(FEATURES)}] });
        // Finished tasks go last and fold, but in a day gone by.
        ed.configure("sink-finished", { enabled: true });
        ed.configure("folds", { closed: !past });
        const marks = agent.map((words) => ({ author: "jay", from: text.indexOf(words), to: text.indexOf(words) + words.length }));
        ed.load(writeAuthors(text, marks), { key: "scene", files: (link) => link });
      };
      window.written = (text, by) => attribute(text, by, "jay", () => null);`,
    resolveDir: `${checkout}/packages/editor`,
  },
  bundle: true, write: false, format: "iife",
});

const browser = await chromium.launch();
const DEVICE = {
  mac: ["desktop", { viewport: { width: 760, height: 1200 } }],
  phone: ["mobile", { viewport: { width: 402, height: 1200 }, isMobile: true, hasTouch: true }],
};
const open = async (on, { text, agent = [], past = false }) => {
  const [platform, options] = DEVICE[on];
  const page = await browser.newPage(options);
  await page.clock.setFixedTime(`${DAY}T12:00:00`);
  // The site's own pictures, so a photo has its size.
  await page.route("http://site.test/**", async (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname === "/") return route.fulfill({ contentType: "text/html", body: "<!doctype html><body style='margin:40px'>" });
    return route.fulfill({ path: `${root}/site/public${pathname}` });
  });
  await page.goto("http://site.test/");
  await page.addScriptTag({ content: editor.outputFiles[0].text });
  await page.evaluate((args) => start(...args), [platform, text, agent, past]);
  await page.waitForFunction(() => !document.querySelector(".bytes-image-unshaped"));
  return page;
};

/** The lines as drawn, the caret marked at the selection's head: on selected rows unseen, but where a popover hangs. */
const drawn = (page) => page.evaluate(() => {
  const content = document.querySelector(".cm-content");
  const copy = content.cloneNode(true);
  const { focusNode, focusOffset } = getSelection();
  if (document.activeElement === content && content.contains(focusNode)) {
    const path = [];
    for (let node = focusNode; node !== content; node = node.parentNode) path.unshift([...node.parentNode.childNodes].indexOf(node));
    const at = path.reduce((node, i) => node.childNodes[i], copy);
    const caret = document.createElement("i");
    caret.className = document.querySelector(".bytes-rows") ? "caret unseen" : "caret";
    if (at.nodeType === Node.TEXT_NODE) at.splitText(focusOffset).before(caret);
    else at.insertBefore(caret, at.childNodes[focusOffset] ?? null);
  }
  copy.querySelectorAll("img.cm-widgetBuffer, span:empty:not([class])").forEach((el) => el.remove());
  copy.querySelectorAll("*").forEach((el) => ["contenteditable", "role", "aria-checked", "aria-label", "tabindex", "title"].forEach((name) => el.removeAttribute(name)));
  copy.querySelectorAll("img").forEach((el) => (el.loading = "lazy"));
  copy.querySelectorAll('[style=""]').forEach((el) => el.removeAttribute("style"));
  return [...copy.children].map((line) => line.outerHTML);
});

/** The scene's own days as marks the page fills with the visitor's: `{iso:3}`, `{day:3}`. */
const dated = (html) => [-365, -1, 0, 1, 2, 3].reduce((text, n) => {
  const shown = new Date(`${day(n)}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  return text.replaceAll(day(n), `{iso:${n}}`).replaceAll(shown, `{day:${n}}`);
}, html);

/** The rules the lines use, media queries settled as that device settles them. */
const styles = (page, html, scope) => page.evaluate(([html, scope]) => {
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
      if (names.includes("bytes-row-selected")) return names.every((name) => used.has(name) || name === "cm-focused");
      if (/:hover|:focus|cm-focused|::selection|cm-(tooltip|panel|gutter)/.test(selector)) return false;
      return names.length ? names.every((name) => used.has(name)) : /^\.\u037c\w+$/.test(selector) && rule.cssText.includes("--bytes");
    });
    if (!kept.length) return [];
    // The note with the keyboard is the active pane's, while nothing over the window has it.
    const own = kept.map((s) => { const rest = s.replace(/\.\u037c\w+/g, "").replace(".cm-focused", "").trim(); return `${s.includes("cm-focused") ? ".mac:not(.asking) .active " : ""}${scope}${rest ? ` ${rest}` : ""}`; });
    return [`${[...new Set(own)].join(", ")} { ${rule.style.cssText} }`];
  });
}, [html, scope]);

/** A press on a row's title. */
const ON_TITLE = { x: 60, y: 12 };

/** Uneven, as hands are. */
const pause = (letter, i) => (letter === " " ? 0.12 : 0.055 + ((i * 7) % 5) * 0.012);

/** The rows with a word that starts so. */
const matching = (rows = [], query) => rows.filter(({ title }) => title.toLowerCase().split(" ").some((word) => word.startsWith(query)));

const play = async (name, scene) => {
  const lines = [];
  const frames = {};
  const pages = {};
  const ui = [[0, scene.ui]];
  const hands = [];
  const scrolls = [];
  const drags = [];
  let { palette = null, chat = null, terminal = null } = scene.ui;
  const show = (t, patch) => {
    if (patch.chat !== undefined) chat = patch.chat;
    if (patch.terminal) terminal = patch.terminal;
    if ("select" in patch) patch = { ...patch, palette: { ...palette, selected: patch.select }, select: undefined };
    if (patch.palette !== undefined) palette = patch.palette;
    ui.push([t, patch]);
  };
  const keep = async (sheet, t, move) => {
    const shown = (await drawn(pages[sheet])).map((html) => {
      const line = dated(html).replaceAll("http://site.test", "");
      if (!lines.includes(line)) lines.push(line);
      return lines.indexOf(line);
    });
    const last = frames[sheet].at(-1)?.[1];
    if (JSON.stringify(last) !== JSON.stringify(shown)) frames[sheet].push([Number(t.toFixed(3)), shown, ...(move ? [1] : [])]);
  };
  const sheets = [
    ...(scene.size ? Object.keys(scene.notes).map((note) => `mac/${note}`) : []),
    ...(scene.phone ? [`phone/${scene.phone}`] : []),
  ];
  for (const sheet of sheets) {
    const [on, note] = sheet.split("/");
    pages[sheet] = await open(on, scene.notes[note]);
    frames[sheet] = [];
    await keep(sheet, 0);
  }

  for (const step of scene.steps) {
    const { on = "mac", note } = step;
    const sheet = `${on}/${note}`;
    const page = pages[sheet];
    let t = step.at;
    if (step.ui) show(t, step.ui);
    if (step.scroll) scrolls.push([t, ...step.scroll]);
    if (step.point) hands.push([t, "mac", step.point]);
    if (step.tap) hands.push(/^[.#]/.test(step.tap) ? [t, "phone", step.tap, null, null, ...(step.moves ? [step.moves] : [])] : [t, "phone", ".cm-line", step.tap]);
    if (step.tick) hands.push([t, on, `[data-note="${note}"] .cm-line`, step.tick, ".bytes-task-box"]);
    if (step.ask) {
      [...step.ask].forEach((letter, i) => {
        const query = step.ask.slice(0, i + 1);
        show(t, { palette: { ...palette, query, section: undefined, rows: matching(step.rows, query) }, ...(i ? {} : { preview: step.preview }) });
        t += 0.16;
      });
    }
    if (step.shell) {
      const line = { at: step.prompt ?? "$", text: "" };
      show(t, { terminal: [...terminal, line] });
      t += 0.4;
      [...step.shell].forEach((letter, i) => {
        show((t += pause(letter, i) * 0.7), { terminal: [...terminal.slice(0, -1), { ...line, text: step.shell.slice(0, i + 1) }] });
      });
    }
    if (step.out) show(t, { terminal: [...terminal, { text: step.out }] });
    if (step.asks) {
      [...step.asks].forEach((letter, i) => show((t += pause(letter, i) * 0.8), { chat: { ...chat, field: step.asks.slice(0, i + 1) } }));
      show(t + 0.5, { chat: { field: "", lines: [...chat.lines, { asked: step.asks }], doing: "Working" }, keys: "↩" });
    }
    if (step.doing !== undefined) show(t, { chat: { ...chat, doing: step.doing } });
    if (step.answer) {
      const { lines: said } = chat;
      const words = step.answer.split(" ");
      words.forEach((_, i) => show(t + i * 0.055, { chat: { ...chat, lines: [...said, { answer: words.slice(0, i + 1).join(" ") }] } }));
    }
    if (!page) continue;
    const at = step.caret ?? step.line;
    if (at) {
      await page.evaluate(([at, end]) => {
        const text = ed.view.state.doc.toString();
        if (!text.includes(at)) throw new Error(`no "${at}" in the note`);
        ed.reveal(text.indexOf(at) + (end ? at.length : 0), 0);
      }, [at, Boolean(step.caret)]);
      await page.locator(".cm-content").focus();
      if (step.back) await page.evaluate((back) => ed.reveal(ed.view.state.selection.main.head - back, 0), step.back);
      if (step.key || step.type) await keep(sheet, t - 0.35);
    }
    if (step.pick) {
      hands.push([t, "mac", `[data-note="${note}"] .cm-line`, step.pick]);
      await page.locator(".cm-line", { hasText: step.pick }).click({ position: ON_TITLE });
    }
    if (step.key) await page.keyboard.press(step.key);
    if (step.link) {
      const typed = `[[${step.link}`;
      const others = step.rows.filter(({ title }) => title !== scene.notes[note].title);
      for (const [i, letter] of [...typed].entries()) {
        await page.keyboard.type(letter);
        await keep(sheet, t);
        const query = typed.slice(2, i + 1);
        if (i) show(t, { links: { query, rows: matching(others, query).slice(0, 5) } });
        t += pause(letter, i) + 0.12;
      }
      t += 0.8;
      show(t, { links: null });
      await page.evaluate((text) => ed.run("autocomplete.complete", { text }), `[[${matching(others, step.link)[0].title}]]`);
    }
    if (step.tick) {
      const box = page.locator(".cm-line", { hasText: step.tick }).locator(".bytes-task-box");
      await (on === "phone" ? box.tap() : box.click());
    }
    if (step.run && !(await page.evaluate((id) => ed.run(id), step.run))) throw new Error(`${name} ${t}: ${step.run} did nothing`);
    if (step.text) {
      const was = await page.evaluate(() => ed.text());
      await page.evaluate((text) => ed.edit(text), typeof step.text === "function" ? step.text(was) : step.text);
    }
    if (step.agent) {
      const was = await page.evaluate(() => ed.text());
      if (!was.includes(step.after)) throw new Error(`no "${step.after}" in ${note}`);
      await page.evaluate(([was, now]) => ed.edit(written(was, now)), [was, was.replace(step.after, step.after + step.agent)]);
    }
    if (step.drag) {
      // The press that lifts a row selects it.
      const press = () => page.locator(".cm-line", { hasText: step.drag }).click({ position: ON_TITLE });
      await press();
      await keep(sheet, t);
      const rows = (await page.evaluate(() => ed.text())).split("\n");
      const at = rows.findIndex((row) => row.includes(step.drag));
      const [row] = rows.splice(at, 1);
      rows.splice(rows.findIndex((each) => each.includes(step.above)), 0, row);
      drags.push([t, note, step.drag, step.above, step.takes]);
      hands.push([t, "mac", `[data-note="${note}"] .cm-line`, step.drag]);
      t += step.takes;
      hands.push([t, "mac", `[data-note="${note}"] .cm-line`, step.drag]);
      await page.evaluate((text) => ed.edit(text), rows.join("\n"));
      await press();
    }
    if (step.type) {
      for (const [i, letter] of [...step.type].entries()) {
        if (letter === "\t") await page.keyboard.press("Tab");
        else await page.keyboard.type(letter);
        t += pause(letter, i) * (step.slow ?? 1) + (letter === "\t" ? 0.35 : 0);
        await keep(sheet, t);
      }
    } else await keep(sheet, t, step.move);
    const sync = async (at, move) => {
      const other = `${on === "mac" ? "phone" : "mac"}/${note}`;
      const text = await page.evaluate(() => ed.text());
      await pages[other].evaluate((text) => ed.update(text), text);
      await keep(other, at, move);
    };
    if (step.sync) await sync(step.sync);
    if (step.tick || step.sinks) {
      await new Promise((sunk) => setTimeout(sunk, 1150));
      await keep(sheet, t + 1, true);
      if (step.sync) await sync(step.sync + 1, true);
    }
  }
  Object.values(frames).forEach((each) => each.sort(([a], [b]) => a - b));
  ui.sort(([a], [b]) => a - b);

  await Promise.all(Object.values(pages).map((page) => page.close()));
  const { size, length, still, phone, terminal: window } = scene;
  const notes = Object.fromEntries(Object.entries(scene.notes).map(([id, { folder, title }]) => [id, { folder, title: dated(title) }]));
  mkdirSync(out, { recursive: true });
  writeFileSync(`${out}/${name}.json`, dated(JSON.stringify({ size, length, still, phone, terminal: window, notes, lines, frames, ui, hands, scrolls, drags })));
  console.log(`${name}: ${lines.length} lines, ${Object.values(frames).flat().length} frames`);
};

const wanted = process.argv.slice(2);
const names = wanted.length ? wanted : Object.keys(SCENES);
await Promise.all(names.map((name) => play(name, SCENES[name])));

// The rules any kept line uses, of every scene there is, in the editor's order.
const rules = [];
for (const on of ["mac", "phone"]) {
  const used = readdirSync(out).filter((file) => file.endsWith(".json")).flatMap((file) => {
    const { lines, frames } = JSON.parse(readFileSync(`${out}/${file}`, "utf8"));
    const ids = Object.entries(frames).filter(([sheet]) => sheet.startsWith(on)).flatMap(([, each]) => each.flatMap(([, shown]) => shown));
    return [...new Set(ids)].map((id) => lines[id]);
  });
  const page = await open(on, { text: Object.values(SCENES).flatMap(({ notes }) => Object.values(notes)).map(({ text }) => text).join("\n\n") });
  rules.push(...(await styles(page, used, `.note-${on}`)));
}
await browser.close();
writeFileSync(`${out}/note.css`, `/* Written by videos/notes.mjs from Bytes' editor; not edited by hand. */\n${rules.join("\n")}\n`);
