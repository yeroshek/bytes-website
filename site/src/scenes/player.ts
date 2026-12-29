/**
 * Plays every scene on the page, each only while it is on screen. A scene is a function of its time and nothing
 * else (`seek`), so videos/film.mjs films it frame by frame; under Reduce Motion it stands still at `still`.
 */
import themes from "../themes.json";
import { bar, chat, dated, layout, links, palette, popover, uiAt, type Scene, type Ui } from "./draw";

/** After dark, the themes a scene tries are dark ones. */
const NIGHT = { "Light Theme": "Dark Theme", "Rose Pine Dawn": "Nord", Everforest: "Tokyo Night", "Catppuccin Latte": "Kanagawa" };
const lit = (scene: Scene): Scene =>
  matchMedia("(prefers-color-scheme: dark)").matches
    ? { ...scene, ui: JSON.parse(Object.entries(NIGHT).reduce((ui, [day, night]) => ui.replaceAll(day, night), JSON.stringify(scene.ui))) }
    : scene;

const scenes = Object.fromEntries(
  Object.entries(import.meta.glob<Scene>("./*.json", { eager: true, import: "default" })).map(([path, scene]) => [
    path.slice(2, -5),
    scene,
  ]),
);

/** From 0 to 1, a spring that settles without swinging: half a second or so. */
const spring = (seconds: number) => (seconds <= 0 ? 0 : 1 - Math.exp(-13 * seconds) * (1 + 13 * seconds));
const ease = (p: number) => {
  const x = Math.max(0, Math.min(1, p));
  return x * x * (3 - 2 * x);
};
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
/** Shown at `at`, gone `hold` seconds later. */
const blink = (since: number, hold: number) => Math.max(0, Math.min(1, since / 0.12, (hold - since) / 0.3));

const THEME = { bg: "--bg", textPrimary: "--text", primary: "--primary", onPrimary: "--on-primary", warning: "--warning", agent: "--agent" };
const paint = (device: HTMLElement, name?: string) => {
  const theme = themes.find((each) => each.name === name);
  Object.entries(THEME).forEach(([key, property]) =>
    theme ? device.style.setProperty(property, theme.color[key as keyof typeof THEME]) : device.style.removeProperty(property),
  );
  device.style.colorScheme = theme?.scheme ?? "";
};

const mount = (root: HTMLElement, scene: Scene) => {
  const find = (selector: string) => root.querySelector<HTMLElement>(selector);
  const mac = find(".mac");
  const side = mac?.closest<HTMLElement>(".side");
  const phone = find(".phone");
  const size: [number, number] = [...(scene.size ?? [0, 0])];
  const lone = scene.ui.every(([, { tabs = [] }]) => tabs.length < 2);

  /** Redraws an element when what it shows changed. */
  const drawn = new Map<Element, string>();
  const draw = (el: HTMLElement | null, html: string) => {
    if (!el || drawn.get(el) === html) return;
    drawn.set(el, html);
    el.innerHTML = html;
  };

  const sheets = Object.entries(scene.frames).map(([sheet, frames]) => ({
    note: root.querySelector<HTMLElement>(`[data-sheet="${sheet}"]`)!,
    frames,
    shown: null as null | (typeof frames)[number],
    /** The lines a move is still sliding, from where they were. */
    sliding: [] as [HTMLElement, number][],
  }));
  const line = (i: number) => {
    const holder = document.createElement("template");
    holder.innerHTML = dated(scene.lines[i]);
    return holder.content.firstChild as HTMLElement;
  };
  const write = (sheet: (typeof sheets)[number], t: number) => {
    const next = sheet.frames.findLast(([at]) => at <= t)!;
    const { children } = sheet.note;
    if (next !== sheet.shown) {
      sheet.sliding.forEach(([el]) => (el.style.translate = ""));
      const was = sheet.shown?.[1] ?? [];
      const tops = new Map(next[2] ? was.map((id, i) => [id, (children[i] as HTMLElement).offsetTop]) : []);
      while (children.length > next[1].length) children[children.length - 1].remove();
      // Only the lines that changed, so the rest of the page is left alone.
      next[1].forEach((id, i) => {
        if (id === was[i] && children[i]) return;
        if (children[i]) children[i].replaceWith(line(id));
        else sheet.note.append(line(id));
      });
      sheet.sliding = next[1].flatMap((id, i) => {
        const el = children[i] as HTMLElement;
        const top = tops.get(id);
        return top === undefined || top === el.offsetTop ? [] : [[el, top - el.offsetTop] as [HTMLElement, number]];
      });
      sheet.shown = next;
    }
    drag(sheet.note, t);
    const left = 1 - spring(t - next[0]);
    sheet.sliding.forEach(([el, from]) => (el.style.translate = left > 0.001 ? `0 ${from * left}px` : ""));
  };

  /** A dragged task under the pointer, and the ones it passes making room. */
  const drag = (note: HTMLElement, t: number) => {
    const now = scene.drags.find(([at, , , , takes]) => t >= at && t < at + takes);
    if (!now || note.dataset.sheet !== `mac/${now[1]}`) return;
    const [at, , task, above, takes] = now;
    const all = [...note.children] as HTMLElement[];
    const place = (text: string) => all.findIndex((el) => el.textContent!.includes(text));
    const [from, to] = [place(task), place(above)];
    const lifted = all[from];
    const far = (all[to].offsetTop - lifted.offsetTop) * ease((t - at - 0.15) / (takes - 0.35));
    lifted.classList.add("lifted");
    lifted.style.translate = `0 ${far}px`;
    lifted.style.scale = `${1 + 0.02 * ease((t - at) / 0.15)}`;
    all.slice(to, from).forEach((el) => {
      const passed = lifted.offsetTop + far < el.offsetTop + el.offsetHeight / 2;
      el.classList.add("passed");
      // By how far past it is, so it is the same at any speed.
      const past = (el.offsetTop + el.offsetHeight / 2 - lifted.offsetTop - far) / (el.offsetHeight / 2);
      el.style.translate = passed ? `0 ${lifted.offsetHeight * ease(past)}px` : "";
    });
  };
  /** 0 to 1 since the ui's `key` was last turned on, or back. */
  const turned = (key: keyof Ui, t: number, slow = 1) => {
    const changes = scene.ui.filter(([at, patch]) => at <= t && key in patch);
    const [at, patch] = changes.at(-1) ?? [0, {} as Partial<Ui>];
    const p = at ? spring((t - at) / slow) : 1;
    // What it was turned to again, words typed in a chat say, is no turn.
    const before = changes.findLast(([, each]) => Boolean(each[key]) !== Boolean(patch[key]));
    const since = changes[changes.indexOf(before!) + 1] ?? changes[0];
    const q = since?.[0] ? spring((t - since[0]) / slow) : 1;
    return patch[key] ? q : before ? 1 - q : 1 - p;
  };

  /** An element's place in its device's points. */
  const placed = (device: HTMLElement, el: Element) => {
    const [outer, inner] = [device.getBoundingClientRect(), el.getBoundingClientRect()];
    const scale = outer.width / device.offsetWidth;
    const [x, y] = [(inner.left - outer.left) / scale, (inner.top - outer.top) / scale];
    return { x, y, w: inner.width / scale, h: inner.height / scale };
  };
  /** Where each click landed, kept, as what it was on may be gone after it. */
  const kept: ReturnType<typeof placed>[] = [];
  const landed = (k: number) => kept[k];
  const aim = (k: number) => {
    const [, on, selector, text, inside] = scene.hands[k];
    const device = on === "mac" ? mac! : phone!;
    const found = [...device.querySelectorAll(selector)].find((el) => !text || el.textContent!.includes(text));
    const el = inside ? found?.querySelector(inside) : found;
    if (el) kept[k] = placed(device, el);
    return landed(k);
  };
  const middle = ({ x, y, w, h }: ReturnType<typeof placed>) => [x + Math.min(w / 2, 130), y + h / 2];

  const hand = (on: "mac" | "phone", t: number) => {
    const el = find(on === "mac" ? ".pointer" : ".tap");
    const mine = scene.hands.flatMap((each, k) => (each[1] === on ? [k] : []));
    if (!el || !mine.length) return;
    const next = mine.findIndex((k) => scene.hands[k][0] >= t);
    const k = next < 0 ? mine.at(-1)! : mine[next];
    const at = scene.hands[k][0];
    const to = t <= at ? aim(k) : landed(k);
    if (!to) return;
    const [x, y] = middle(to);
    const near = Math.min(...mine.map((each) => Math.abs(scene.hands[each][0] - t)));
    const press = Math.max(0, 1 - near / 0.14);
    if (on === "mac") mac!.classList.toggle("on-tab", mine.some((each) => scene.hands[each][2] === ".switch" && scene.hands[each][0] - t < 0.35 && t - scene.hands[each][0] < 0.8));
    if (on === "phone") {
      // One that drags stays down, and goes where it is dragged.
      const held = mine.findLast((each) => scene.hands[each][0] <= t);
      const [down, , , , , moves] = held === undefined ? [] : scene.hands[held];
      if (moves && down !== undefined && t < down + moves[2] + 0.3) {
        const [hx, hy] = middle(landed(held!));
        const p = ease((t - down) / moves[2]);
        el.style.transform = `translate(${hx + moves[0] * p}px, ${hy + moves[1] * p}px)`;
        el.style.opacity = String(Math.max(0, Math.min(1, (down + moves[2] + 0.3 - t) / 0.2)));
        return;
      }
      // A finger only comes down, just before its tap, and lifts just after.
      const last = next > 0 && t - scene.hands[mine[next - 1]][0] < at - t ? landed(mine[next - 1]) : to;
      const [fx, fy] = middle(last ?? to);
      el.style.transform = `translate(${fx}px, ${fy}px) scale(${1.3 - 0.3 * press})`;
      el.style.opacity = String(Math.max(0, Math.min(1, (0.36 - near) / 0.2)));
      return;
    }
    const before = next < 0 ? null : landed(mine[next - 1]);
    const [fx, fy] = before ? middle(before) : [size[0] * 0.62, size[1] * 0.82];
    const p = next < 0 ? 1 : spring((t - (at - 0.95)) / 1.25);
    el.style.transform = `translate(${mix(fx, x, p)}px, ${mix(fy, y, p)}px) scale(${1 - 0.14 * press})`;
  };

  const panes = [...root.querySelectorAll<HTMLElement>(".pane")];
  const place = (state: Ui, row: number) => {
    const places = layout(state, size, row);
    panes.forEach((pane) => {
      const id = pane.dataset.note!;
      const at = places.get(id);
      pane.hidden = !at;
      if (!at) return;
      pane.style.cssText = `left:${at.x}px;top:${at.y}px;width:${at.w}px;height:${at.h}px`;
      pane.classList.toggle("active", id === state.active);
      const status = pane.querySelector<HTMLElement>(".status")!;
      status.textContent = dated(state.status?.[id] ?? "");
      status.hidden = !status.textContent;
    });
  };
  /** Where a tile showing `view` points of a wider window looks: at the popover, else the text of the note to `look` at. */
  const focus = (state: Ui, view: number, row: number) => {
    const under = state.popover && landed(lastHand);
    if (under) return Math.min(under.x + Math.min(under.w / 2, 200), size[0] - 176) - view / 2;
    const { x, w } = layout(state, size, row).get(state.look ?? state.active)!;
    return w < view ? x + (w - view) / 2 : x + Math.max((w - 672) / 2, Math.min(64, w / 10)) - 28;
  };

  const float = find(".mac .float");
  const sheet = find(".phone .float");
  const hang = () => {
    const el = float?.firstElementChild as HTMLElement | null;
    if (!el || !mac) return;
    if (el.matches(".calendar, .hangs")) return;
    if (el.matches(".links")) {
      // Its rows' text lines up with the brackets.
      const line = mac.querySelector(".pane.active .caret")!.closest(".cm-line")!;
      const opens = [...line.querySelectorAll<HTMLElement>(".bytes-link-syntax, .bytes-mark")].findLast((each) => each.textContent!.startsWith("[") && !each.matches(".bytes-link-syntax *"))!;
      // By offsets, which a leaning window's angle leaves alone.
      let [x, y] = [-14, opens.offsetHeight + 6];
      for (let each: HTMLElement | null = opens; each && each !== mac; each = each.offsetParent as HTMLElement | null) [x, y] = [x + each.offsetLeft, y + each.offsetTop];
      el.style.left = `${Math.max(8, Math.min(x, size[0] - el.offsetWidth - 8))}px`;
      el.style.top = `${y}px`;
      return;
    }
    const caret = el.matches(".when") && mac.querySelector(".pane.active .caret");
    const under = caret ? placed(mac, caret) : el.matches(".popover") ? landed(lastHand) : null;
    if (!under) return;
    const x = Math.min(Math.max(under.x + (caret ? 0 : Math.min(under.w / 2, 200) - 160), 16), size[0] - el.offsetWidth - 16);
    const below = under.y + under.h + (caret ? 8 : 14);
    const fits = below + el.offsetHeight + (caret ? 16 : 10) < size[1];
    el.style.left = `${x}px`;
    el.style.top = `${fits ? below : Math.max(caret ? 68 : 8, under.y - el.offsetHeight - (caret ? 8 : 14))}px`;
    el.classList.toggle("above", !fits);
    if (!caret) el.style.setProperty("--arrow", `${under.x + Math.min(under.w / 2, 200) - x}px`);
  };
  let lastHand = 0;
  let theme: string | undefined;

  const seek = (t: number) => {
    const { state, pressed, changed, scrolled } = uiAt(scene, t);
    lastHand = scene.hands.findLastIndex(([at]) => at <= t);
    if (mac) {
      // A lone note's window is as narrow as a phone needs it.
      const width = Math.round(Math.min(scene.size![0], Math.max(400, (side!.clientWidth - 32) / 0.74)));
      if (lone && width !== size[0]) side!.style.setProperty("--w", String((size[0] = width)));
      // Where the page makes a window taller or lower, it has the points for it.
      const { clientWidth, clientHeight } = mac.parentElement!;
      const height = Math.round((size[0] * clientHeight) / clientWidth);
      if (Math.abs(height - size[1]) > 4) side!.style.setProperty("--h", String((size[1] = height)));
      if (state.theme !== theme) paint(mac, (theme = state.theme));
      draw(find(".bar"), bar(scene, state));
      place(state, mix(scrolled.from, scrolled.to, spring(t - scrolled.at)));
      mac.classList.remove("scrolled");
      mac.classList.toggle("cards", !state.single && state.tabs.length > 1);
      mac.classList.toggle("dimmed", Boolean(state.palette && state.palette.kind !== "calendar"));
      mac.classList.toggle("asking", Boolean(state.palette || state.popover || state.chat));
    }
    sheets.forEach((sheet) => write(sheet, t));
    if (mac) {
      scene.scrolls.forEach(([at, note, y], k) => {
        if (t < at && k) return;
        const from = scene.scrolls.slice(0, k).findLast((each) => each[1] === note)?.[2] ?? 0;
        const by = mix(from, y, spring((t - at) / 1.8));
        find(`[data-sheet="mac/${note}"]`)!.style.translate = `0 ${-by}px`;
        if (note === state.active) mac.classList.toggle("scrolled", by > 1);
      });
      draw(float, palette(state.palette) || popover(state.popover) || links(state.links) || chat(state.chat));
      if (state.chat) {
        const open = turned("chat", t);
        (float!.firstElementChild as HTMLElement).style.scale = String(open);
        float!.style.opacity = String(open);
      } else float!.style.opacity = "";
      mac.style.setProperty("--quiet", String(turned("quiet", t, 1.6)));
      hang();
      // On a phone it is seen in part, and what opens over it opens in that part.
      const scale = mac.getBoundingClientRect().width / size[0];
      const view = side!.clientWidth / scale;
      const spare = Math.max(0, size[0] + 32 / scale - view);
      const { state: before, scrolled: was } = uiAt(scene, Math.max(0, changed - 0.001));
      // One note or all of them is a cut, as in the app; from one to the next, the view moves over.
      const from = before.single === state.single ? focus(before, view, was.to) : focus(state, view, scrolled.to);
      const look = Math.max(0, Math.min(spare, mix(from, focus(state, view, scrolled.to), spring(t - changed)) + 16 / scale));
      mac.parentElement!.style.translate = spare ? `${(spare / 2 - look) * scale}px` : "";
      mac.style.setProperty("--unseen", `${Math.max(0, spare - look - 16 / scale)}px`);
      hand("mac", t);
    }
    if (phone) {
      (["keyboard", "home", "swiped", "pulled"] as const).forEach((key) =>
        phone.style.setProperty(`--${key}`, String(turned(key, t, key === "pulled" || key === "swiped" ? 1.5 : 1))),
      );
      if (!mac) draw(sheet, palette(state.palette));
      const count = find(".count");
      if (count) count.textContent = state.count ?? "";
      phone.classList.toggle("typing", state.keyboard === true);
      phone.classList.toggle("on-text", state.text === true);
      hand("phone", t);
    }
    const keys = find(".keys")!;
    if (state.keys) keys.textContent = state.keys;
    keys.style.opacity = String(blink(t - pressed, 1.7));
    // The end fades into the start.
    root.style.setProperty("--shown", String(Math.max(0, Math.min(1, t / 0.3, (scene.length - t) / 0.3))));
  };
  return { seek, length: scene.length, still: scene.still };
};

const mounted = Object.fromEntries(
  [...document.querySelectorAll<HTMLElement>("[data-scene]")].map((root) => {
    const player = mount(root, lit(scenes[root.dataset.scene!]));
    let t = 0;
    let last = 0;
    let frame = 0;
    const step = (now: number) => {
      // A frame's time can be earlier than the clock was when it was asked for.
      t = (t + Math.max(0, Math.min(0.1, (now - last) / 1000))) % player.length;
      last = now;
      player.seek(t);
      frame = requestAnimationFrame(step);
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // Up to it, not only at it: a click lands where the ones before it left the pointer.
      for (let at = 0; at < player.still; at += 0.1) player.seek(at);
      player.seek(player.still);
    } else {
      new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(frame);
        if (!entry.isIntersecting) return;
        // The photos of a note it opens later start loading now, so they are there by then.
        root.querySelectorAll("img").forEach((img) => (img.loading = "eager"));
        last = performance.now();
        frame = requestAnimationFrame(step);
      }).observe(root);
    }
    return [root.dataset.scene!, player];
  }),
);
Object.assign(window, { scenes: mounted });
