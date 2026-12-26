/**
 * The window round the notes, as HTML: tabs, palettes, popovers and the phone's bars, to the app's measures in
 * points. Pure, so the page is built with a scene's first moment and the player redraws from the same code.
 */

export interface Row {
  title: string;
  right: string;
  checked?: boolean;
}
export interface Palette {
  kind: "list" | "when";
  prompt?: string;
  query: string;
  section?: string;
  rows: Row[];
  selected: number;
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
export interface Ui {
  tabs: string[];
  active: string;
  single?: boolean;
  status?: Record<string, string>;
  palette?: Palette | null;
  popover?: Popover | null;
  theme?: string;
  keyboard?: boolean;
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
  phone?: string;
  notes: Record<string, { folder: string; title: string }>;
  lines: string[];
  frames: Record<string, Frame[]>;
  ui: [number, Partial<Ui>][];
  hands: [at: number, on: "mac" | "phone", selector: string, text?: string, inside?: string][];
  scrolls: [at: number, note: string, y: number][];
}

/** The window's state after every change up to `t`, and when its layout and its keys last changed. */
export const uiAt = ({ ui }: Scene, t: number) => {
  let state = {} as Ui;
  let laidOut = -9;
  let pressed = -9;
  let changed = -9;
  ui.filter(([at]) => at <= t).forEach(([at, patch]) => {
    if (at && patch.single !== undefined && patch.single !== state.single) laidOut = at;
    if (patch.keys) pressed = at;
    changed = at;
    state = { ...state, ...patch };
    const { preview } = patch;
    if (preview) {
      const tabs = state.tabs.map((id) => (id === state.active ? preview : id));
      state = { ...state, tabs: [...new Set(tabs)], active: preview };
    }
  });
  return { state, laidOut, pressed, changed };
};

export const BAR = 52;
const GAP = 6;
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  shown: number;
}
/** Where each note is: one over the whole window, or a card for every tab. */
export const layout = ({ tabs, active, single }: Ui, [width, height]: [number, number]) => {
  const w = (width - GAP * (tabs.length + 1)) / tabs.length;
  return new Map<string, Rect>(
    tabs.map((id, i) => [
      id,
      single
        ? // The others wait past the edge they come in from.
          { x: Math.sign(i - tabs.indexOf(active)) * width * 0.4, y: BAR, w: width, h: height - BAR, shown: Number(id === active) }
        : { x: GAP + i * (w + GAP), y: BAR, w, h: height - BAR - GAP, shown: 1 },
    ]),
  );
};

const DAY = 864e5;
const on = (n: number) => new Date(Date.now() + n * DAY);
const local = (date: Date, options: Intl.DateTimeFormatOptions) => date.toLocaleDateString("en-US", options);
/** The scene's days as today's visitor has them: `{iso:3}`, `{day:3}`, `{weekday:3}`. */
export const dated = (html: string) =>
  html
    .replace(/\{iso:(-?\d)\}/g, (_, n) => on(Number(n)).toLocaleDateString("en-CA"))
    .replace(/\{day:(-?\d)\}/g, (_, n) => local(on(Number(n)), { month: "short", day: "numeric", year: "numeric" }))
    .replace(/\{weekday:(-?\d)\}/g, (_, n) => local(on(Number(n)), { weekday: "short", month: "short", day: "numeric" }));

const icon = (box: string, size: number, path: string, line = 1.6) => {
  const [, , w, h] = box.split(" ").map(Number);
  return `<svg viewBox="${box}" width="${size}" height="${(size * h) / w}" fill="none" stroke="currentColor" stroke-width="${line}" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
};
const jay = `<svg viewBox="1388 1040 110 102" width="19" fill="currentColor"><path d="M1452.30 1066.92C1452.30 1069.67 1453.04 1072.13 1454.54 1074.40L1494.03 1133.60C1495.80 1136.26 1493.90 1139.82 1490.70 1139.82L1440.88 1139.82C1415.82 1139.82 1395.72 1111.10 1400.42 1085.15C1401.12 1081.17 1400.93 1078.08 1399.97 1075.86L1391.97 1063.84C1390.20 1061.18 1392.11 1057.62 1395.30 1057.62L1403.70 1057.62C1407.45 1048.11 1416.68 1041.72 1427.10 1041.72C1441.02 1041.72 1452.30 1053.00 1452.30 1066.92ZM1410.45 1062.62C1409.99 1064.38 1408.40 1065.62 1406.58 1065.62L1402.76 1065.62L1406.85 1071.75C1406.96 1071.93 1407.06 1072.11 1407.15 1072.30C1408.94 1076.19 1409.28 1080.95 1408.30 1086.55C1404.43 1107.91 1421.16 1131.82 1440.88 1131.82L1483.22 1131.82L1481.38 1129.05C1478.48 1127.90 1475.15 1126.68 1470.27 1124.94C1469.71 1124.74 1467.69 1124.03 1467.30 1123.88C1454.42 1119.31 1448.09 1116.72 1442.24 1113.23C1434.16 1108.41 1429.77 1102.91 1429.77 1096.07C1429.77 1087.30 1436.88 1080.19 1445.65 1080.19C1446.74 1080.19 1447.84 1080.27 1448.95 1080.43L1447.88 1078.83C1445.50 1075.24 1444.30 1071.24 1444.30 1066.92C1444.30 1057.42 1436.60 1049.72 1427.10 1049.72C1419.26 1049.72 1412.41 1055.02 1410.45 1062.62ZM1435.02 1096.07C1435.02 1100.68 1438.27 1104.75 1444.92 1108.72C1450.38 1111.97 1456.51 1114.48 1469.05 1118.94C1469.45 1119.08 1471.47 1119.79 1472.03 1120.00C1473.63 1120.56 1475.07 1121.08 1476.38 1121.56L1453.42 1087.14C1451.19 1086.09 1448.31 1085.44 1445.65 1085.44C1439.78 1085.44 1435.02 1090.20 1435.02 1096.07ZM1430.77 1066.39C1430.77 1068.71 1428.89 1070.59 1426.57 1070.59C1424.25 1070.59 1422.37 1068.71 1422.37 1066.39C1422.37 1064.07 1424.25 1062.19 1426.57 1062.19C1428.89 1062.19 1430.77 1064.07 1430.77 1066.39Z"/></svg>`;
const plus = icon("0 0 16 16", 16, '<path d="M8 1v14M1 8h14"/>');

const label = ({ folder, title }: { folder: string; title: string }) =>
  `<span>${folder ? `<em>${folder} › </em>` : ""}${dated(title)}</span>`;

/** The toolbar: the tabs in a bar of their own between the buttons, or a lone note's path on the window. */
export const bar = ({ notes }: Scene, { tabs, active, single }: Ui) => {
  const arrows = single ? '<path d="M7 1v4h4M5 11V7H1M11 1 7 5M1 11l4-4"/>' : '<path d="M7 1h4v4M5 11H1V7M11 1 7 5M1 11l4-4"/>';
  const strip = tabs.map((id) => {
    const at = id === active;
    const end = at ? `<u class="switch${single ? " lit" : ""}">${icon("0 0 12 12", 10, arrows, 1.7)}</u>` : "";
    return `<div class="tab${at ? " active" : ""}" data-note="${id}">${label(notes[id])}${end}</div>`;
  });
  return `<i></i><i></i><i></i><b>${icon("0 0 20 16", 20, '<rect x=".75" y=".75" width="18.5" height="14.5" rx="3"/><path d="M7.5 1v14M3 4.5h2M3 7h2M3 9.5h2"/>', 1.5)}</b>${
    tabs.length > 1 ? `<div class="strip">${strip.join("")}</div>` : `<div class="lone">${tabs.map((id) => label(notes[id])).join("")}</div>`
  }<b>${plus}</b>`;
};

const box = (checked: boolean) =>
  `<svg class="check" data-on="${checked}" viewBox="0 0 16 16" width="17"><rect x="1" y="1" width="14" height="14" rx="3.5"/><path d="m4.700 8.300 2.300 2.300 4.400-5"/></svg>`;

/** The day picker: a field, then the days it reads in what is typed, or the months. */
const when = ({ query }: Palette) => {
  const field = `<p class="field">${query || "<em>When</em>"}</p>`;
  if (query === "+") return field;
  if (query) {
    const day = icon("0 0 14 14", 14, '<rect x="1" y="2" width="12" height="11" rx="2.500"/><path d="M1 5.500h12M4 .8v2M10 .8v2"/>', 1.4);
    return dated(`${field}<p class="day on">${day}{weekday:3}<em>in 3 days</em></p>`);
  }
  const now = new Date();
  const month = (ahead: number) => {
    const first = new Date(now.getFullYear(), now.getMonth() + ahead, 1);
    const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const cells = [...Array(first.getDay()).fill(0), ...Array.from({ length: days }, (_, i) => i + 1)];
    return `<h6>${local(first, { month: "long", year: "numeric" })}</h6><div class="month">${cells
      .map((day) => `<span${!ahead && day === now.getDate() ? ' class="on"' : ""}>${day || ""}</span>`)
      .join("")}</div>`;
  };
  const star = '<svg viewBox="0 0 16 16" width="15" fill="var(--warning)"><path d="m8 .8 2.200 4.700 5.100.6-3.800 3.500 1 5.100L8 12.200l-4.500 2.500 1-5.100L.7 6.100l5.100-.6z"/></svg>';
  const sun = '<svg viewBox="0 0 16 16" width="15" fill="var(--primary)"><path d="M3.500 11a4.500 4.500 0 0 1 9 0zM.8 12.500h14.400V14H.800zM7.300 1h1.400v3H7.300z"/></svg>';
  return `${field}<p class="day">${star}Today</p><p class="day">${sun}Tomorrow</p><div class="month names">${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((name) => `<span>${name}</span>`).join("")}</div><div class="months">${month(0)}${month(1)}</div>`;
};

export const palette = (shown: Palette | null | undefined) => {
  if (!shown) return "";
  if (shown.kind === "when") return `<div class="palette when">${when(shown)}</div>`;
  const { prompt, query, section, rows, selected, checked, action } = shown;
  const mark = (title: string) => {
    const at = query ? title.toLowerCase().search(new RegExp(`\\b${query}`)) : -1;
    return at < 0 ? title : `${title.slice(0, at)}<mark>${title.slice(at, at + query.length)}</mark>${title.slice(at + query.length)}`;
  };
  return `<div class="palette"><p class="field">${query}<i class="caret"></i>${query ? "" : `<em>${prompt}</em>`}</p><ul>${section ? `<h6>${section}</h6>` : ""}${rows
    .map(
      (row, i) =>
        `<li${i === selected ? ' class="on"' : ""}>${row.checked === undefined ? "" : box(row.checked)}<span>${mark(row.title)}</span><em>${i === checked ? "✓" : row.right}</em></li>`,
    )
    .join("")}</ul>${action ? `<footer><button class="action" tabindex="-1">${action}</button></footer>` : ""}</div>`;
};

export const popover = (shown: Popover | null | undefined) => {
  if (!shown) return "";
  const { change, by, text, comments = by ? [[by, text]] : [] } = shown;
  return `<div class="popover"><div>${change ? `<strong>${change}</strong>` : ""}${comments
    .map(([who, says]) => `<p><b>${who}</b>${says}</p>`)
    .join("")}</div><footer>${change ? '<button class="reject" tabindex="-1">Reject</button>' : ""}<button class="accept" tabindex="-1">${change ? "Accept" : "Resolve"}</button></footer></div>`;
};

const key = (letter: string) => `<span>${letter}</span>`;
const letters = (row: string) => [...row].map(key).join("");
/** The phone's bars and buttons; the keyboard waits under its edge. */
export const phone = ({ folder, title }: { folder: string; title: string }) => ({
  top: `<div class="status-bar"><span>9:41</span><s></s><svg viewBox="0 0 52 14" width="52" fill="currentColor"><path d="M9 3.200c2.300 0 4.400.9 6 2.400l1.200-1.300A10.500 10.500 0 0 0 9 1.400a10.500 10.500 0 0 0-7.200 2.900L3 5.600a8.700 8.700 0 0 1 6-2.400zM9 7c1.300 0 2.500.5 3.400 1.300l1.200-1.300A6.700 6.700 0 0 0 9 5.200 6.700 6.700 0 0 0 4.400 7l1.200 1.300A5 5 0 0 1 9 7zM9 9.200c-.8 0-1.500.3-2 .8l2 2.200 2-2.200c-.5-.5-1.200-.8-2-.8z"/><rect x="24.500" y="1" width="23" height="11.500" rx="3.600" fill="none" stroke="currentColor" opacity=".4"/><rect x="26" y="2.500" width="20" height="8.500" rx="2.300"/><path d="M49 5v3.600c.9-.3 1.400-1 1.400-1.800S49.900 5.300 49 5z" opacity=".5"/></svg></div><div class="nav"><b>${icon("0 0 12 20", 11, '<path d="M10 2 2 10l8 8"/>', 2.6)}</b><span>${title}<em>${folder}</em></span><b>${icon("0 0 20 4", 20, '<path d="M2 2h.01M10 2h.01M18 2h.01"/>', 4)}</b></div>`,
  end: `<b class="jay">${jay}</b><b class="add">${plus}</b><div class="keyboard"><div class="tools">${[
    '<rect x="2" y="2" width="14" height="14" rx="3"/><path d="m6 9.300 2.200 2.200L12.500 7"/>',
    '<path d="M2 3h14M2 7h9M2 11h14M2 15h9"/>',
    '<path d="M8 3.500h8M8 9h8M8 14.500h8M2 3.500h2M2 9h2M2 14.500h2"/>',
    '<path d="M15 11A7 7 0 1 1 7 3a5.600 5.600 0 0 0 8 8z"/>',
    '<rect x="2" y="3" width="14" height="13" rx="2.500"/><path d="M2 7h14M6 1.500v3M12 1.500v3"/>',
  ].map((path) => icon("0 0 18 18", 20, path)).join("")}<u id="hide">${icon("0 0 22 18", 24, '<rect x="1" y="1" width="20" height="11" rx="2.500"/><path d="M5 5h.01M9 5h.01M13 5h.01M17 5h.01M7 8.500h8M9 15l2 2 2-2"/>')}</u></div><div class="row">${letters("qwertyuiop")}</div><div class="row">${letters("asdfghjkl")}</div><div class="row"><span class="wide">⇧</span>${letters("zxcvbnm")}<span class="wide">⌫</span></div><div class="row"><span class="wide">123</span><span class="space"></span><span class="wide" id="return">return</span></div></div>`,
});
export const jayButton = `<b class="jay">${jay}</b>`;
