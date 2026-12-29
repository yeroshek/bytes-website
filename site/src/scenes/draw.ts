/**
 * The window round the notes, as HTML: tabs, palettes, popovers and the phone's bars, to the app's measures in
 * points. Pure, so the page is built with a scene's first moment and the player redraws from the same code.
 */

export interface Row {
  title: string;
  right: string;
  checked?: boolean;
  /** Where the note is, said before its name; and a row that is a folder itself. */
  within?: string;
  folder?: boolean;
}
export interface Palette {
  kind: "list" | "when" | "calendar";
  prompt?: string;
  query: string;
  section?: string;
  rows: Row[];
  selected: number;
  /** It hangs under the active tab, not in the corner. */
  hangs?: boolean;
  /** The daily folder a calendar shows. */
  folder?: string;
  /** The row in use, ticked at its end. */
  checked?: number;
  /** What ⌘Return does, as a button under the list. */
  action?: string;
}
export interface Popover {
  change?: string;
  by?: string;
  text?: string;
  comments?: [string, string][];
}
export interface Chat {
  lines: { asked?: string; answer?: string }[];
  field: string;
  /** What Jay is at while it works. */
  doing?: string;
}
export interface Ui {
  tabs: string[];
  active: string;
  /** The note a phone shows when it isn't the active one: a phone sees only a part of the window. */
  look?: string;
  single?: boolean;
  status?: Record<string, string>;
  palette?: Palette | null;
  popover?: Popover | null;
  /** The notes a `[[` being typed could name, listed at it. */
  links?: { query: string; rows: Row[] } | null;
  theme?: string;
  /** The bars, faded while the user writes. */
  quiet?: boolean;
  chat?: Chat | null;
  /** The iPhone: the keyboard, the list of notes and what is done to it, and another app sharing to Bytes. */
  keyboard?: boolean;
  /** The bar over it is for text, not a task. */
  text?: boolean;
  home?: boolean;
  count?: string;
  swiped?: boolean;
  pulled?: boolean;
  web?: boolean;
  sheet?: boolean;
  compose?: boolean;
  /** The keys just pressed, shown under the window for a moment. */
  keys?: string;
  /** A note the palette shows in the active tab before it is chosen. */
  preview?: string;
}
type Frame = [at: number, lines: number[], moved?: 1];
export interface Scene {
  size?: [number, number];
  length: number;
  still: number;
  /** The file as it is on disk. */
  raw?: string;
  phone?: string;
  notes: Record<string, { folder: string; title: string }>;
  lines: string[];
  frames: Record<string, Frame[]>;
  ui: [number, Partial<Ui>][];
  hands: [at: number, on: "mac" | "phone", selector: string, text?: string | null, inside?: string | null, moves?: [number, number, number]][];
  scrolls: [at: number, note: string, y: number][];
  /** A task dragged above another, and the seconds it takes. */
  drags: [at: number, note: string, task: string, above: string, takes: number][];
}

export const BAR = 52;
const GAP = 6;
/** The app's: a card for every tab, in equal shares, and past this the row scrolls. */
const LEAST = 300;
const share = (tabs: string[], width: number) => Math.max(LEAST, (width - GAP * (tabs.length + 1)) / tabs.length);
/** Where the row of cards scrolls to show the active one whole: the least move from `row`. */
const shows = ({ tabs, active, single }: Ui, width: number, row: number) => {
  if (single) return 0;
  const step = share(tabs, width) + GAP;
  const start = tabs.indexOf(active) * step;
  return Math.min(start, Math.max(row, start + step + GAP - width));
};

/** The window's state after every change up to `t`, when it and its keys last changed, and its row's last scroll. */
export const uiAt = ({ ui, size }: Scene, t: number) => {
  let state = {} as Ui;
  let pressed = -9;
  let changed = -9;
  let scrolled = { from: 0, to: 0, at: -9 };
  ui.filter(([at]) => at <= t).forEach(([at, patch]) => {
    if (patch.keys) pressed = at;
    changed = at;
    state = { ...state, ...patch };
    const { preview } = patch;
    if (preview) {
      const tabs = state.tabs.map((id) => (id === state.active ? preview : id));
      state = { ...state, tabs: [...new Set(tabs)], active: preview };
    }
    if (!size) return;
    const to = shows(state, size[0], scrolled.to);
    // From one note to all of them is a cut.
    if (to !== scrolled.to) scrolled = { from: "single" in patch ? to : scrolled.to, to, at };
  });
  return { state, pressed, changed, scrolled };
};

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** Where each note is: one over the whole window, or a card for every tab in a row scrolled by `row`. */
export const layout = ({ tabs, active, single }: Ui, [width, height]: [number, number], row = 0) => {
  if (single) return new Map<string, Rect>([[active, { x: 0, y: 0, w: width, h: height }]]);
  const w = share(tabs, width);
  return new Map<string, Rect>(tabs.map((id, i) => [id, { x: GAP + i * (w + GAP) - row, y: BAR + GAP, w, h: height - BAR - 2 * GAP }]));
};

/** The day `n` days from now; -365 is this day last year. */
const on = (n: string) => {
  const day = new Date();
  if (n === "-365") day.setFullYear(day.getFullYear() - 1);
  else day.setDate(day.getDate() + Number(n));
  return day;
};
const local = (date: Date, options: Intl.DateTimeFormatOptions) => date.toLocaleDateString("en-US", options);
/** The scene's days as today's visitor has them: `{iso:3}`, `{day:3}`, `{weekday:3}`, `{year:-365}`. */
export const dated = (html: string) =>
  html.replace(/\{(iso|day|weekday|year):(-?\d+)\}/g, (_, as, n) =>
    as === "iso"
      ? on(n).toLocaleDateString("en-CA")
      : local(on(n), as === "year" ? { year: "numeric" } : as === "day" ? { month: "short", day: "numeric", year: "numeric" } : { weekday: "short", month: "short", day: "numeric" }),
  );

const icon = (box: string, size: number, path: string, line = 1.6) => {
  const [, , w, h] = box.split(" ").map(Number);
  return `<svg viewBox="${box}" width="${size}" height="${(size * h) / w}" fill="none" stroke="currentColor" stroke-width="${line}" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
};
const jay = `<svg viewBox="1388 1040 110 102" width="19" fill="currentColor"><path d="M1452.30 1066.92C1452.30 1069.67 1453.04 1072.13 1454.54 1074.40L1494.03 1133.60C1495.80 1136.26 1493.90 1139.82 1490.70 1139.82L1440.88 1139.82C1415.82 1139.82 1395.72 1111.10 1400.42 1085.15C1401.12 1081.17 1400.93 1078.08 1399.97 1075.86L1391.97 1063.84C1390.20 1061.18 1392.11 1057.62 1395.30 1057.62L1403.70 1057.62C1407.45 1048.11 1416.68 1041.72 1427.10 1041.72C1441.02 1041.72 1452.30 1053.00 1452.30 1066.92ZM1410.45 1062.62C1409.99 1064.38 1408.40 1065.62 1406.58 1065.62L1402.76 1065.62L1406.85 1071.75C1406.96 1071.93 1407.06 1072.11 1407.15 1072.30C1408.94 1076.19 1409.28 1080.95 1408.30 1086.55C1404.43 1107.91 1421.16 1131.82 1440.88 1131.82L1483.22 1131.82L1481.38 1129.05C1478.48 1127.90 1475.15 1126.68 1470.27 1124.94C1469.71 1124.74 1467.69 1124.03 1467.30 1123.88C1454.42 1119.31 1448.09 1116.72 1442.24 1113.23C1434.16 1108.41 1429.77 1102.91 1429.77 1096.07C1429.77 1087.30 1436.88 1080.19 1445.65 1080.19C1446.74 1080.19 1447.84 1080.27 1448.95 1080.43L1447.88 1078.83C1445.50 1075.24 1444.30 1071.24 1444.30 1066.92C1444.30 1057.42 1436.60 1049.72 1427.10 1049.72C1419.26 1049.72 1412.41 1055.02 1410.45 1062.62ZM1435.02 1096.07C1435.02 1100.68 1438.27 1104.75 1444.92 1108.72C1450.38 1111.97 1456.51 1114.48 1469.05 1118.94C1469.45 1119.08 1471.47 1119.79 1472.03 1120.00C1473.63 1120.56 1475.07 1121.08 1476.38 1121.56L1453.42 1087.14C1451.19 1086.09 1448.31 1085.44 1445.65 1085.44C1439.78 1085.44 1435.02 1090.20 1435.02 1096.07ZM1430.77 1066.39C1430.77 1068.71 1428.89 1070.59 1426.57 1070.59C1424.25 1070.59 1422.37 1068.71 1422.37 1066.39C1422.37 1064.07 1424.25 1062.19 1426.57 1062.19C1428.89 1062.19 1430.77 1064.07 1430.77 1066.39Z"/></svg>`;
const plus = icon("0 0 14 14", 14, '<path d="M7 .8v12.400M.8 7h12.400"/>', 1.6);
const days = `<svg viewBox="0 0 17 16" width="17" fill="currentColor"><path fill-rule="evenodd" d="M3 .500h11A2.500 2.500 0 0 1 16.500 3v10a2.500 2.500 0 0 1-2.500 2.500H3A2.500 2.500 0 0 1 .500 13V3A2.500 2.500 0 0 1 3 .500zM2 5v7.800A1.200 1.200 0 0 0 3.200 14h10.600a1.200 1.200 0 0 0 1.200-1.200V5z"/>${[
  [7, 9.4, 11.8],
  [4.6, 7, 9.4, 11.8],
  [4.6, 7, 9.4],
]
  .flatMap((row, y) => row.map((x) => `<circle cx="${x}" cy="${7 + y * 2.3}" r=".75"/>`))
  .join("")}</svg>`;

const label = ({ folder, title }: { folder: string; title: string }, whole = true) =>
  `<span>${folder && whole ? `<em>${folder} › </em>` : ""}${dated(title)}</span>`;

/** The toolbar: the tabs in a bar of their own between the buttons, or a lone note's path on the window. */
export const bar = (scene: Scene, { tabs, active, single }: Ui) => {
  const { notes } = scene;
  const arrows = single ? '<path d="M7 1v4h4M5 11V7H1M11 1 7 5M1 11l4-4"/>' : '<path d="M7 1h4v4M5 11H1V7M11 1 7 5M1 11l4-4"/>';
  // The active one's folder is the last to go as the bar narrows.
  const roomy = scene.size![0] / tabs.length > LEAST;
  const strip = tabs.map((id) => {
    const at = id === active;
    const end = at ? `<u class="switch${single ? " lit" : ""}">${icon("0 0 12 12", 10, arrows, 1.7)}</u>` : "";
    return `<div class="tab${at ? " active" : ""}" data-note="${id}">${label(notes[id], at || roomy)}${end}</div>`;
  });
  return `<i></i><i></i><i></i><b>${icon("0 0 20 16", 20, '<rect x=".75" y=".75" width="18.5" height="14.5" rx="3"/><path d="M7.5 1v14M3 4.5h2M3 7h2M3 9.5h2"/>', 1.5)}</b>${
    tabs.length > 1 ? `<div class="strip">${strip.join("")}</div>` : `<div class="lone">${tabs.map((id) => `<div>${label(notes[id])}</div>`).join("")}</div>`
  }<b class="pair">${days}${plus}</b>`;
};

const box = (checked: boolean) =>
  `<svg class="check" data-on="${checked}" viewBox="0 0 14 14" width="14"><rect x=".5" y=".5" width="13" height="13" rx="2.500"/><path d="m4 7.300 2 2.300 4-5.200"/></svg>`;

const names = `<div class="month names">${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((name) => `<span>${name}</span>`).join("")}</div>`;
/** A month, `ahead` of this one: the days with a note in ink, `chosen` days from today on the accent. */
const month = (ahead: number, chosen = 0, noted = false) => {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth() + ahead, 1);
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cursor = on(String(chosen)).toDateString();
  const cells = Array.from({ length: days }, (_, i) => {
    const day = new Date(first.getFullYear(), first.getMonth(), i + 1);
    const kind = day.toDateString() === cursor ? "on" : day.toDateString() === now.toDateString() ? "today" : noted && day < now && (i * 7) % 5 ? "noted" : "";
    return `<span class="${kind}">${i + 1}</span>`;
  });
  return `<h6>${local(first, { month: "long", year: "numeric" })}</h6><div class="month">${"<span></span>".repeat(first.getDay())}${cells.join("")}</div>`;
};

/** The day picker: a field, then the days it reads in what is typed, or the months. */
const when = ({ query }: Palette) => {
  const field = `<p class="field">${query || "<em>When</em>"}</p>`;
  if (query === "+") return field;
  if (query) {
    const day = icon("0 0 14 14", 14, '<rect x="1" y="2" width="12" height="11" rx="2.500"/><path d="M1 5.500h12M4 .8v2M10 .8v2"/>', 1.4);
    return dated(`${field}<p class="day on">${day}{weekday:3}<em>in 3 days</em></p>`);
  }
  const star = '<svg viewBox="0 0 16 16" width="15" fill="var(--warning)"><path d="m8 .8 2.200 4.700 5.100.6-3.800 3.500 1 5.100L8 12.200l-4.500 2.500 1-5.100L.7 6.100l5.100-.6z"/></svg>';
  const sun = '<svg viewBox="0 0 16 16" width="15" fill="var(--primary)"><path d="M3.500 11a4.500 4.500 0 0 1 9 0zM.8 12.500h14.400V14H.800zM7.300 1h1.400v3H7.300z"/></svg>';
  return `${field}<p class="day at">${star}Today</p><p class="day">${sun}Tomorrow</p>${names}<div class="months">${month(0)}${month(1)}</div>`;
};

const glass = icon("0 0 18 18", 17, '<circle cx="7.500" cy="7.500" r="5.500"/><path d="m12 12 4.500 4.500"/>', 1.8);
const folder = icon("0 0 18 16", 16, '<path d="M1.500 13V3a1.500 1.500 0 0 1 1.500-1.500h3.500l1.800 2H15A1.500 1.500 0 0 1 16.500 5v8a1.500 1.500 0 0 1-1.500 1.500H3A1.500 1.500 0 0 1 1.500 13z"/>', 1.4);
const cross = icon("0 0 14 14", 15, '<path d="m1.500 1.500 11 11M12.500 1.500l-11 11"/>', 1.8);
/** A title with what was typed of it marked. */
const mark = (title: string, query: string) => {
  const at = query ? title.toLowerCase().search(new RegExp(`\\b${query}`)) : -1;
  return at < 0 ? title : `${title.slice(0, at)}<mark>${title.slice(at, at + query.length)}</mark>${title.slice(at + query.length)}`;
};
export const links = (shown: Ui["links"]) =>
  shown ? `<ul class="palette links">${shown.rows.map(({ title, right }, i) => `<li${i ? "" : ' class="on"'}><span>${mark(title, shown.query)}</span><em>${right}</em></li>`).join("")}</ul>` : "";
export const palette = (shown: Palette | null | undefined) => {
  if (!shown) return "";
  if (shown.kind === "when") return `<div class="palette when">${when(shown)}</div>`;
  if (shown.kind === "calendar")
    return `<div class="popover when calendar"><p class="folders">${["Daily", "Journal"].map((name) => `<u${name === shown.folder ? ' class="on"' : ""}>${name}</u>`).join("")}</p>${names}<div class="months">${month(-1, shown.selected, true)}${month(0, shown.selected, true)}</div></div>`;
  const { prompt, query, section, rows, selected, checked, action, hangs } = shown;
  // Of a path only its last part is looked for in the names.
  const sought = query.split("/").at(-1)!;
  return `<div class="palette${query ? " typed" : ""}${hangs ? " hangs" : ""}"><p class="field">${glass}${query}<i class="caret"></i>${query ? "" : `<em>${prompt}</em>`}</p><ul>${section ? `<h6>${section}</h6>` : ""}${rows
    .map(
      (row, i) =>
        `<li${i === selected ? ' class="on"' : ""}>${row.checked === undefined ? "" : box(row.checked)}${row.folder ? folder : ""}<span>${row.within ? `<em>${row.within} › </em>` : ""}${mark(row.title, sought)}</span><em>${i === checked ? "✓" : row.right}</em></li>`,
    )
    .join("")}</ul><b>${cross}</b>${action ? `<footer><button class="action" tabindex="-1">${action}</button></footer>` : ""}</div>`;
};

export const popover = (shown: Popover | null | undefined) => {
  if (!shown) return "";
  const { change, by, text, comments = by ? [[by, text]] : [] } = shown;
  return `<div class="popover"><div>${change ? `<strong>${change}</strong>` : ""}${comments
    .map(([who, says]) => `<p><b>${who}</b>${says}</p>`)
    .join("")}</div><footer>${change ? '<button class="reject" tabindex="-1">Reject</button>' : ""}<button class="accept" tabindex="-1">${change ? "Accept" : "Resolve"}</button></footer></div>`;
};

const working = icon("0 0 16 16", 16, '<path d="M8 1.500v2.500M8 12v2.500M1.500 8H4M12 8h2.500M3.400 3.400l1.800 1.800M10.800 10.800l1.800 1.800M3.400 12.600l1.800-1.800M10.800 5.200l1.800-1.800"/>', 1.5);
export const chat = (shown: Chat | null | undefined) => {
  if (!shown) return "";
  const { lines, field, doing } = shown;
  const said = lines.map(({ asked, answer }) => (asked ? `<p class="asked"><span>${asked}</span></p>` : `<p>${answer}</p>`)).join("");
  const prompts = ["Cut 10%", "Cut 20%", "Highlight clichés", "Ask clarifying questions on the vaguest points"];
  const page = said
    ? `<div class="said">${said}${doing ? `<p class="doing">${working}${doing}</p>` : ""}</div>`
    : field
      ? ""
      : `<ul class="said">${prompts.map((prompt, i) => `<li${i ? "" : ' class="on"'}>${prompt}</li>`).join("")}</ul>`;
  return `<div class="chat">${page}<p class="ask">${field}<i class="caret"></i>${field ? "" : "<em>Ask Jay</em>"}${doing ? "<u></u>" : ""}</p></div>`;
};

const key = (letter: string) => `<span>${letter}</span>`;
const letters = (row: string) => [...row].map(key).join("");
const card = (icon: string, name: string, day: string, count: string) =>
  `<div class="card"><div>${icon}<strong class="count">${count}</strong></div>${name}<em>${day}</em></div>`;
const calendar = `<b class="round">${icon("0 0 18 18", 18, '<rect x="2" y="3" width="14" height="13" rx="2.500"/><path d="M2 7h14M6 1.500v3M12 1.500v3"/>', 1.6)}</b>`;
/** The iPhone's first screen: search, today in each daily folder, pinned and recent notes. */
export const home = `<div class="pulled"><p class="search">${glass}Search…</p><div class="today-cards">${card(calendar, "Daily", "Today", "")}${card(calendar, "Journal", "Yesterday", "")}</div><h5>Pinned</h5><div class="rows"><div class="pin"><span>🚀 2.0 Launch</span><u class="acts"><u>Rename</u><u>Move</u><u>Delete</u></u></div><div><span>📚 Books</span></div></div><h5>Recent</h5><div class="rows"><div><span>🐝 Bugs</span><em>Orbit</em></div><div><span>Acme pilot</span><em>Customers</em></div><div><span>Why plain files</span><em>Writing</em></div><div><span>Board update</span><em>Meetings</em></div></div></div>`;
const apps = [
  ["Messages", "#34c759", '<path d="M9 2.500c4 0 7 2.500 7 5.800s-3 5.800-7 5.800c-.7 0-1.300 0-2-.2L4 15.500l.4-2.800C3 11.600 2 10 2 8.300c0-3.300 3-5.800 7-5.800z" fill="currentColor"/>'],
  ["Mail", "#1e8fff", '<rect x="1.500" y="3.500" width="15" height="11" rx="2"/><path d="m2 5 7 5 7-5"/>'],
  ["Files", "#7b8794", '<path d="M1.500 14V4.500h5l1.500 2h8.500V14z"/>'],
].map(([name, ground, path]) => `<span><u style="background:${ground}">${icon("0 0 18 18", 34, path, 1.4)}</u>${name}</span>`);
/** Another app's page, the share sheet over it, and what Bytes makes of it. */
export const web = `<div class="site"><h4>Five days in New York</h4><p>One subway card, two pairs of shoes, and no plan after four in the afternoon.</p><img loading="lazy" src="/photos/skyline.jpg" alt=""><p>Start downtown and walk north. The museums can wait, the light won't.</p></div><div class="browser"><span>slowroads.example</span><u class="share">${icon("0 0 18 22", 18, '<path d="M9 14V2M5 5.500 9 1.500l4 4M5 9H2.500v11h13V9H13"/>', 1.7)}</u></div><div class="sheet"><p>Five days in New York<em>slowroads.example</em></p><div><span class="bytes"><img src="/icon.svg" alt="">Bytes</span>${apps.join("")}</div></div><div class="compose"><header><u>Cancel</u><strong>Bytes</strong><u class="save">Save</u></header><p>Five days in New York</p><p>https://slowroads.example/new-york<i class="caret"></i></p></div>`;

/** The bar over the keyboard: `on-text` has what a paragraph takes, a task what a task does. */
const tools = [
  ["style", "text", '<path d="M1 14 5.500 3 10 14M2.600 10.500h5.800M16.500 8v6M16.500 11a2.700 3 0 1 1-5.400 0a2.700 3 0 1 1 5.400 0"/>'],
  ["bold", "text", '<path d="M5 3h5a3 3 0 0 1 0 6H5zM5 9h6a3.200 3.200 0 0 1 0 6.500H5z" stroke-width="2.400"/>'],
  ["italic", "text", '<path d="M7.500 3H14M4 15h6.500M11 3 7 15"/>'],
  ["task", "", '<rect x="2" y="2" width="14" height="14" rx="3"/><path d="m6 9.300 2.200 2.200L12.500 7"/>'],
  ["notes", "task", '<path d="M2 3h14M2 7h9M2 11h14M2 15h9"/>'],
  ["subtask", "task", '<path d="M8 3.500h8M8 9h8M8 14.500h8M2 3.500h2M2 9h2M2 14.500h2"/>'],
  ["evening", "task", '<path d="M15 11A7 7 0 1 1 7 3a5.600 5.600 0 0 0 8 8z"/>'],
  ["day", "task", '<rect x="2" y="3" width="14" height="13" rx="2.500"/><path d="M2 7h14M6 1.500v3M12 1.500v3"/>'],
  ["more", "", '<path d="M6.500 6.500V4A2.500 2.500 0 1 0 4 6.500h10A2.500 2.500 0 1 0 11.500 4v10a2.500 2.500 0 1 0 2.500-2.500H4A2.500 2.500 0 1 0 6.500 14z"/>'],
].map(([id, on, path]) => `<u id="${id}" class="${on}">${icon("0 0 18 18", 20, path)}</u>`).join("");
/** The phone's bars and buttons; the keyboard waits under its edge. */
export const phone = ({ folder, title }: { folder: string; title: string }) => ({
  clock: `<div class="status-bar"><span>9:41</span><s></s><svg viewBox="0 0 52 14" width="52" fill="currentColor"><path d="M9 3.200c2.300 0 4.400.9 6 2.400l1.200-1.300A10.500 10.500 0 0 0 9 1.400a10.500 10.500 0 0 0-7.200 2.900L3 5.600a8.700 8.700 0 0 1 6-2.400zM9 7c1.300 0 2.500.5 3.400 1.300l1.200-1.300A6.700 6.700 0 0 0 9 5.200 6.700 6.700 0 0 0 4.400 7l1.200 1.300A5 5 0 0 1 9 7zM9 9.200c-.8 0-1.500.3-2 .8l2 2.200 2-2.200c-.5-.5-1.200-.8-2-.8z"/><rect x="24.500" y="1" width="23" height="11.500" rx="3.600" fill="none" stroke="currentColor" opacity=".4"/><rect x="26" y="2.500" width="20" height="8.500" rx="2.300"/><path d="M49 5v3.600c.9-.3 1.400-1 1.400-1.800S49.900 5.300 49 5z" opacity=".5"/></svg></div>`,
  top: `<div class="nav"><b>${icon("0 0 12 20", 11, '<path d="M10 2 2 10l8 8"/>', 2.6)}</b><span>${title}<em>${folder}</em></span><b>${icon("0 0 20 4", 20, '<path d="M2 2h.01M10 2h.01M18 2h.01"/>', 4)}</b></div>`,
  buttons: `<b class="jay">${jay}</b><b class="add">${plus}</b>`,
  keyboard: `<div class="keyboard"><div class="tools">${tools}<u id="hide">${icon("0 0 22 18", 24, '<rect x="1" y="1" width="20" height="11" rx="2.500"/><path d="M5 5h.01M9 5h.01M13 5h.01M17 5h.01M7 8.500h8M9 15l2 2 2-2"/>')}</u></div><div class="guesses"><span>and</span><span>to</span><span>the</span></div><div class="row">${letters("qwertyuiop")}</div><div class="row">${letters("asdfghjkl")}</div><div class="row"><span class="wide shift">${icon("0 0 20 18", 20, '<path d="M10 1.500 2 9.500h4v6h8v-6h4z"/>')}</span>${letters("zxcvbnm")}<span class="wide delete">${icon("0 0 22 16", 22, '<path d="M7 1.500h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H7L1 8zM10.500 5.500l5 5M15.500 5.500l-5 5"/>')}</span></div><div class="row"><span class="wide">123</span><span class="wide">${icon("0 0 22 22", 22, '<circle cx="11" cy="11" r="9.500"/><path d="M6.500 12.500a4.600 4.600 0 0 0 9 0zM8 7.500v1M14 7.500v1"/>')}</span><span class="space"></span><span class="wide" id="return">${icon("0 0 22 16", 22, '<path d="M20.500 2v6H2M7 3 2 8l5 5"/>', 1.8)}</span></div><div class="under">${icon("0 0 26 26", 27, '<circle cx="13" cy="13" r="11.500"/><path d="M1.500 13h23M13 1.500c-8 7-8 16 0 23M13 1.500c8 7 8 16 0 23M3.500 7h19M3.500 19h19"/>', 1.5)}${icon("0 0 18 28", 18, '<rect x="5.500" y="1.500" width="7" height="15" rx="3.500"/><path d="M1.500 12v1.500a7.500 7.500 0 0 0 15 0V12M9 21v5M5 26h8"/>', 1.6)}</div></div>`,
});
export const jayButton = `<b class="jay">${jay}</b>`;
