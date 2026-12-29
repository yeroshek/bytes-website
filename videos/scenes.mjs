/**
 * What happens in each scene on the page, in seconds. videos/notes.mjs plays the notes in Bytes' own editor;
 * site/src/scenes/ draws the window round them.
 *
 * A step has a time (`at`) and any of:
 *   note, on      the note it edits and the device it is typed on ("mac" unless said)
 *   caret, line   the caret after that text, or in the line that has it, first
 *   key, type, run, text   keys, letters, an editor command, or a new text
 *   tick          a click on that task's box; a second later it sinks to the finished ones, as set in Bytes
 *   link          [[ and a few letters typed, the notes listed at them, and the first chosen
 *   ui            what changes in the window: tabs, active, single, palette, popover, keys, status
 *   ask           letters typed in the open palette (the iPhone's is `sheet`), after its `folder`, the rows left at each, and the note it previews
 *   ask Jay       asks: typed in the chat's field; doing: what it is at; answer: what it says
 *   drag          a task dragged above another, over `takes` seconds
 *   point, tap    where the pointer clicks on the Mac, or a finger on the iPhone
 *   scroll        a note scrolled to that many points
 *
 * A scene's `size` is its window's, whatever it shows: cards that don't fit it scroll, as in the app.
 * `phone` names the notes an iPhone goes through; one marked `phone` is on no Mac.
 * A note marked `past` is a day gone by, whose finished tasks stay in sight.
 *
 * The editor's clock is stopped on DAY, so `day(3)` is always three days on; the page shows the visitor's
 * own dates in their place.
 */

export const DAY = "2031-07-02";
export const day = (n) => new Date(Date.parse(DAY) + n * 864e5).toISOString().slice(0, 10);

const today = { folder: "Daily", title: "Today" };
const launch = { folder: "Orbit", title: "🚀 2.0 Launch" };
const bugs = { folder: "Orbit", title: "🐝 Bugs" };
const roadmap = { folder: "Orbit", title: "Roadmap" };
const books = { folder: "Lists", title: "📚 Books" };

const list = (prompt, rows, more = {}) => ({ kind: "list", prompt, query: "", rows, selected: 0, ...more });
const row = (title, right, more = {}) => ({ title, right, ...more });

/** The vault: one person's work on a small product, days, lists and life. */
const notes = [
  row("Today", "Daily"),
  row("🚀 2.0 Launch", "Orbit"),
  row("🐝 Bugs", "Orbit"),
  row("Why plain files", "Writing"),
  row("Yesterday", "Daily"),
  row("Acme pilot", "Orbit › Customers"),
  row("📚 Books", "Lists"),
  row("Roadmap", "Orbit"),
  row("Board update", "Meetings"),
  row("🏔️ Iceland", "Life"),
  row("Launch post", "Writing"),
  row("1:1 with Ana", "Meetings"),
  row("Onboarding", "Orbit"),
  row("Pricing", "Orbit"),
  row("Launch week, hour by hour", "Orbit"),
  row("🥥 Goals", "Life"),
  row("Metrics", "Orbit"),
  row("Launch video script", "Writing"),
  row("🍿 Movies", "Lists"),
  row("On saying no", "Writing"),
  row("Lessons from the 1.0 launch", "Archive"),
  row("Half marathon", "Life"),
  row("Apps to watch", "Lists"),
];
/** Those of them that are not work. */
const own = notes.filter(({ right }) => !/^(Orbit|Daily)/.test(right));
/** What the folder of the note on screen holds. */
const orbit = [
  row("Customers", "", { folder: true, within: "Orbit" }),
  ...["🚀 2.0 Launch", "🐝 Bugs", "Launch week, hour by hour", "Metrics", "Onboarding", "Pricing", "Roadmap"].map((name) => row(name, "", { within: "Orbit" })),
];
const commands = [
  row("Add Notes", ""),
  row("Calendar…", "⌘⇧C"),
  row("Fold All", "⌥⇧⌘←"),
  row("Go to Heading…", "⌘G"),
  row("Light Theme…", ""),
  row("New Note", "⌘N"),
  row("Open Note…", "⌘O"),
  row("Schedule…", "⌘R"),
];
const LAUNCH = `# 🚀 2.0 Launch

**Goal:** a thousand teams in the first month, and nobody woken up at night.

## Must have
- [ ] Single sign-on
- [ ] Import from CSV
- [ ] Sync on slow Wi-Fi [[🐝 Bugs]]
- [x] New onboarding
- [x] Yearly plans
- [x] Status page in ten languages
- [x] Audit log
- [x] Dark mode
- [x] Faster search

## Nice to have
- [ ] Weekly digest by email
- [ ] Custom domains
- [x] Keyboard shortcuts
- [x] Slack alerts
`;
const TODAY = `# ${day(0)}

- [ ] Reply to Acme about the pilot
- [ ] Review the pricing page [[Pricing]]
- [x] Run, 8 km
- [x] Inbox to zero
- [x] Approve the icon

## Standup
- Sync is down to 40 ms, it was 900
- Ana takes the pricing page
- Beta invites go out on Thursday
`;
const BUGS = `# 🐝 Bugs

- [ ] Sync stalls on slow Wi-Fi
- [ ] Two alerts for one outage
- [ ] Calendar opens on the wrong month
- [ ] Emoji cut off in the sidebar
- [ ] Undo forgets the last word
- [ ] Dark mode flashes white at launch
- [ ] Long names push the date away
- [x] Crash on an empty folder
- [x] Login loops in Safari
- [x] Wrong time zone in reports
- [x] Search misses accents
- [x] Slow start with 10,000 notes
- [x] Graph flickers while scrolling
- [x] Copied links lose their title
`;
const BOOKS = `# 📚 Books

## Reading
- [ ] Gödel, Escher, Bach
- [ ] The Mom Test

## Next
- [ ] Thinking, Fast and Slow
- [ ] The Soul of a New Machine
- [ ] Meditations
- [ ] Children of Time
- [ ] Masters of Doom
- [x] Dune
- [x] Snow Crash
- [x] Deep Work
- [x] Zen and the Art of Motorcycle Maintenance
`;
const ICELAND = `# 🏔️ Iceland

Ten days round the island, and nothing planned after four.

## Before
- [ ] Renew the passport
- [ ] Rent a car
- [ ] Pack
    Layers, no big coat.
    - [ ] Swimsuit
    - [ ] Headlamp
    - [x] Wool socks
- [ ] Find a cat sitter
- [x] Take the days off
- [x] Ask Leo about the roads

## To see
- The black beach at Vík
- A hot spring with nobody in it
- Puffins, if they are still there
`;
const LOOPS = `# Gödel, Escher, Bach

It isn't really about the three of them. It's about **strange loops**: you climb, level by level, and find yourself where you began.

Bach has a canon that rises a tone each time round, until it is back in its first key. Escher has a waterfall that feeds itself.

Gödel has a sentence that says of itself: *this can't be proved here*.

## The ant colony
No ant knows where it is going, but the colony does. Maybe a mind is made that way too, out of parts that don't have one.
`;
const ROADMAP = `# Roadmap

- [[🚀 2.0 Launch]]
- [[Onboarding]]
- [[Pricing]]

## Now
- [ ] Single sign-on
- [ ] Import from CSV
- [x] Yearly plans
- [x] New onboarding

## Next
- [ ] An app for the iPad
- [ ] Alerts by phone call
- [ ] Reports for the whole company

## Not now
Chat. Everybody asks, nobody would switch.
`;
/** Today, with a task that holds a checklist. */
const MORNING = TODAY.replace("- [ ] Review", `- [ ] Write the launch post
    Short, and no big words.
    - [ ] Pick three screenshots
    - [ ] Ask Ana to read it
    - [x] First draft
- [ ] Review`);

export const SCENES = {
  /**
   * A morning. On the Mac a thought in the journal becomes a task in the launch note, is given a day, and is done there
   * among that day's tasks, yesterday's rolled over. The iPhone has a story and notes of its own: a gift idea written
   * down, a trip found by search, a list of books. Each is watched alone, so nothing done on one shows on the other.
   */
  main: {
    size: [760, 860],
    length: 43.6,
    still: 36.8,
    notes: {
      journal: { folder: "Journal", title: "Today", text: `# {weekday:0} at 07:40, at home

Slept well. Rain all night, and the street is still empty.

Read the beta notes again over coffee. Nobody asks for more features. They ask what others do with it.
` },
      launch: { ...launch, text: LAUNCH },
      today: { ...today, text: MORNING },
      bugs: { ...bugs, text: BUGS },
      roadmap: { ...roadmap, text: ROADMAP },
      books: { ...books, text: BOOKS, phone: true },
      iceland: { folder: "Life", title: "🏔️ Iceland", text: ICELAND, phone: true },
      fresh: { folder: "", title: "Untitled", text: "# ", phone: true },
    },
    phone: ["fresh", "iceland", "books"],
    ui: { tabs: ["journal", "bugs", "roadmap"], active: "journal", single: true, home: true, count: "3 of 6", status: { today: "→ 2" } },
    steps: [
      { at: 0.6, note: "journal", caret: "do with it.", key: "Enter" },
      { at: 0.65, note: "journal", key: "Enter" },
      { at: 0.9, note: "journal", type: "So the launch should open with one team's story." },

      { at: 5.8, ui: { palette: list("Search notes", notes, { section: "Recent" }), keys: "⌘O" } },
      { at: 6.8, ask: "lau", rows: notes, preview: "launch" },
      { at: 8.2, ui: { palette: null, keys: "↩" } },
      { at: 9.2, note: "launch", caret: "Import from CSV", key: "Enter" },
      { at: 9.5, note: "launch", type: "Tell one team's story" },
      { at: 12, ui: { palette: { kind: "when", query: "", rows: [], selected: 0 }, keys: "⌘R" } },
      { at: 13.6, ui: { palette: null, keys: "↩" } },
      { at: 13.65, note: "launch", text: (was) => was.replace("team's story", `team's story [[${day(0)}]]`) },
      { at: 13.7, note: "today", text: (was) => was.replace("[[Pricing]]", "[[Pricing]]\n- [ ] Tell one team's story [[🚀 2.0 Launch]]") },

      { at: 15.4, ui: { palette: { kind: "calendar", folder: "Daily", query: "", rows: [], selected: 0 }, preview: "today", keys: "⌘⇧C" } },
      { at: 15.5, note: "launch", caret: "woken up at night." },
      { at: 17.2, ui: { palette: null, keys: "↩" } },
      { at: 18.4, point: ".pane.active .status", ui: { palette: list("Roll Over Tasks", [
        row("Send the investor update", "", { checked: true }),
        row("Book flights", "", { checked: true }),
      ], { action: "Roll Over Tasks (2) ⌘↩" }) } },
      { at: 20.2, point: ".palette .action", ui: { palette: null, status: {} } },
      { at: 20.22, note: "today", text: (was) => was.replace("2.0 Launch]]", "2.0 Launch]]\n- [ ] Send the investor update\n- [ ] Book flights [[🏔️ Iceland]]") },

      { at: 21.8, note: "today", tick: "Reply to Acme" },
      { at: 23.4, note: "today", pick: "Write the launch post" },
      { at: 24, note: "today", run: "note.unfold", ui: { keys: "⌥⌘→" } },
      { at: 25.2, note: "today", tick: "Pick three screenshots" },
      { at: 27, note: "today", tick: "Ask Ana to read it" },
      { at: 28.8, note: "today", run: "note.fold", line: "Write the launch post", ui: { keys: "⌥⌘←" } },

      { at: 30.2, point: ".switch", ui: { single: false, keys: "⌘⇧↩" } },

      { at: 31.6, point: '.tab[data-note="bugs"]', ui: { active: "bugs" } },
      { at: 32.6, ui: { palette: list("Folder or note", orbit, { query: "Orbit/", hangs: true, selected: 2 }), keys: "⌘L" } },
      { at: 33.8, ask: "lau", folder: "Orbit/", rows: orbit, preview: "launch" },
      { at: 35.4, ui: { palette: null, keys: "↩" } },
      // The task is one in both notes.
      { at: 37.8, note: "today", tick: "Tell one team's story", ui: { active: "today" } },
      { at: 38.25, note: "launch", text: (was) => was.replace("[ ] Tell", "[x] Tell") },
      { at: 39.25, note: "launch", move: true, text: (was) => {
        const [done] = was.match(/- \[x\] Tell.*\n/);
        return was.replace(done, "").replace("- [x] New", `${done}- [x] New`);
      } },

      { at: 1.2, tap: ".add", ui: { page: "fresh", home: false, keyboard: true, text: true } },
      { at: 2, note: "fresh", on: "phone", caret: "# ", type: "Gift for Ana", slow: 1.5 },
      { at: 4.2, note: "fresh", on: "phone", key: "Enter", tap: "#return", ui: { fresh: "Gift for Ana" } },
      { at: 4.7, note: "fresh", on: "phone", type: "That teapot from the market", slow: 1.4 },
      { at: 8.8, tap: ".edge", moves: [300, 0, 0.7], ui: { home: true, keyboard: false } },
      { at: 10.4, tap: ".home .search", moves: [0, 120, 0.8], ui: { pulled: true } },
      { at: 11.3, ui: { pulled: false, keyboard: true, sheet: list("Search notes", own, { section: "Recent" }) } },
      { at: 12.4, on: "phone", ask: "ice", rows: own },
      { at: 14, tap: ".palette li", ui: { sheet: null, page: "iceland", home: false, keyboard: false } },
      { at: 15.8, note: "iceland", on: "phone", tick: "Renew the passport" },
      { at: 17.8, note: "iceland", on: "phone", line: "Pack", run: "note.unfold", tap: "[data-note=iceland] .bytes-fold-count" },
      { at: 19.4, note: "iceland", on: "phone", tick: "Swimsuit" },
      { at: 21.2, note: "iceland", on: "phone", tick: "Headlamp" },
      { at: 23.4, note: "iceland", on: "phone", tap: "Rent a car", caret: "Rent a car", ui: { keyboard: true, text: false } },
      { at: 24.4, note: "iceland", on: "phone", key: "Enter", tap: "#return" },
      { at: 24.9, note: "iceland", on: "phone", type: "Save the map offline", slow: 1.5 },
      { at: 29, tap: "#hide", ui: { keyboard: false } },
      { at: 30.4, note: "iceland", on: "phone", tick: "Rent a car" },
      { at: 32.8, tap: ".edge", moves: [300, 0, 0.7], ui: { home: true } },
      { at: 34.4, tap: ".home .pin + div", ui: { page: "books", home: false } },
      { at: 36, note: "books", on: "phone", tick: "Gödel" },
      { at: 38, note: "books", on: "phone", tick: "Meditations" },
      { at: 40.4, tap: ".edge", moves: [300, 0, 0.7], ui: { home: true } },
    ],
  },

  /** One note standing still, which the page shows beside the file it is. */
  file: {
    size: [600, 640],
    length: 1e9,
    still: 1,
    raw: "launch",
    notes: { launch: { ...launch, text: `# 🚀 2.0 Launch

**Goal:** a thousand teams in the first month, and *nobody* woken up at night. The plan by the hour is in [[Launch week, hour by hour]].

- [ ] Rewrite the sync engine
    Two Macs, one note, edits a second apart.
    - [ ] Merge by paragraph
    - [ ] Show a conflict, never hide it
    - [x] Write the failing test
- [ ] New pricing page [[Pricing]]
    Three plans, and a price for each.
    - [ ] Ask Ana for the numbers
    - [x] Cut the comparison table
- [ ] Record the demo [[${day(3)}]]
- [x] New onboarding
- [x] Yearly plans
- [x] Audit log
- [x] Dark mode
- [x] Faster search

## Nice to have
- [ ] Weekly digest by email
- [ ] Custom domains
- [x] Keyboard shortcuts
- [x] Slack alerts
` } },
    ui: { tabs: ["launch"], active: "launch", single: true },
    steps: [],
  },

  /** One note, or all of them side by side. */
  panes: {
    size: [760, 620],
    length: 15,
    still: 3.4,
    notes: { roadmap: { ...roadmap, text: ROADMAP }, books: { ...books, text: BOOKS }, loops: { folder: "", title: "Gödel, Escher, Bach", text: LOOPS } },
    ui: { tabs: ["roadmap", "loops", "books"], active: "loops", single: true },
    steps: [
      { at: 2, point: ".switch", ui: { single: false, keys: "⌘⇧↩" } },
      { at: 4.4, point: '.tab[data-note="books"]', ui: { active: "books" } },
      { at: 6.4, point: '.tab[data-note="roadmap"]', ui: { active: "roadmap" } },
      { at: 8.6, point: ".switch", ui: { single: true, keys: "⌘⇧↩" } },
      { at: 10.4, point: '.tab[data-note="books"]', ui: { active: "books" } },
      { at: 12.4, point: '.tab[data-note="loops"]', ui: { active: "loops" } },
    ],
  },

  /** Tasks that hold notes and a checklist, moved with the keyboard; the finished ones fold away. */
  tasks: {
    size: [520, 600],
    length: 17,
    still: 6.6,
    notes: { launch: { ...launch, text: `# 🚀 2.0 Launch

- [ ] Rewrite the sync engine
    Two Macs, one note, edits a second apart.
    - [ ] Merge by paragraph
    - [ ] Show a conflict, never hide it
    - [x] Write the failing test
- [ ] New pricing page
- [ ] Import from CSV
- [ ] Record the demo
- [x] New onboarding
- [x] Yearly plans
- [x] Audit log
- [x] Dark mode
- [x] Faster search
- [x] Status page in ten languages

## Nice to have
- [ ] Weekly digest by email
- [ ] Custom domains
- [x] Keyboard shortcuts
- [x] Slack alerts
` } },
    ui: { tabs: ["launch"], active: "launch", single: true },
    steps: [
      { at: 1, note: "launch", pick: "Rewrite the sync engine" },
      { at: 1.8, note: "launch", run: "note.unfold", ui: { keys: "⌥⌘→" } },
      { at: 3.4, note: "launch", tick: "Merge by paragraph" },
      { at: 7, note: "launch", run: "note.fold", line: "Rewrite the sync", ui: { keys: "⌥⌘←" } },
      { at: 9, note: "launch", drag: "Record the demo", above: "New pricing page", takes: 1.5 },
      { at: 12.3, note: "launch", key: "ControlOrMeta+.", sinks: true, ui: { keys: "⌘." } },
    ],
  },

  /** A day in a few letters; the task shows in that day's note, and is one task in both. */
  schedule: {
    size: [900, 640],
    length: 16,
    still: 6.4,
    notes: {
      acme: { folder: "Customers", title: "Acme pilot", text: `# Acme pilot

Forty seats, from this month. **Next:** the contract.

- [ ] Answer the security questions
- [ ] Send the contract
- [ ] Plan the kick-off with Ana
- [x] Demo for the whole team
- [x] Agree on a price

## What they need
- Single sign-on before anything else
- One invoice a year
- A person to call, not a form
` },
      then: { folder: "Daily", title: "{day:3}", text: `# ${day(3)}

- [ ] Prepare the board update [[Board update]]
- [ ] Pay the quarterly taxes

## Notes
` },
    },
    ui: { tabs: ["acme", "then"], active: "acme", single: false },
    steps: [
      { at: 1.4, note: "acme", pick: "Send the contract" },
      { at: 2.4, ui: { palette: { kind: "when", query: "", rows: [], selected: 0 }, keys: "⌘R" } },
      { at: 4.2, ask: "+3" },
      { at: 6.6, ui: { palette: null, keys: "↩" } },
      { at: 6.65, note: "acme", text: (was) => was.replace("the contract\n- [ ] Plan", `the contract [[${day(3)}]]\n- [ ] Plan`) },
      { at: 7, note: "then", text: (was) => was.replace("taxes", "taxes\n- [ ] Send the contract [[Acme pilot]]") },
      { at: 10, note: "then", tick: "Send the contract", ui: { active: "then" } },
      { at: 10.35, note: "acme", text: (was) => was.replace("[ ] Send", "[x] Send") },
      { at: 11.35, note: "acme", move: true, text: (was) => {
        const [sent] = was.match(/- \[x\] Send.*\n/);
        return was.replace(sent, "").replace("- [x] Demo", `${sent}- [x] Demo`);
      } },
    ],
  },

  /** Yesterday's open tasks brought over, and one of today's left for the evening. */
  evening: {
    size: [520, 600],
    length: 15,
    still: 7.6,
    notes: { today: { ...today, text: `# ${day(0)}

- [ ] Reply to Acme about the pilot
- [ ] Review the pricing page [[Pricing]]
- [ ] Read the interviews
- [x] Run, 8 km
- [x] Inbox to zero

## 🌙 Evening
- [ ] Call home
` } },
    ui: { tabs: ["today"], active: "today", single: true, status: { today: "→ 2" } },
    steps: [
      { at: 1.4, point: ".pane.active .status", ui: { palette: list("Roll Over Tasks", [
        row("Send the investor update", "", { checked: true }),
        row("Book flights", "", { checked: true }),
      ], { action: "Roll Over Tasks (2) ⌘↩" }) } },
      { at: 3.6, point: ".palette .action", ui: { palette: null, status: {} } },
      { at: 3.62, note: "today", text: (was) => was.replace("the interviews", "the interviews\n- [ ] Send the investor update\n- [ ] Book flights [[🏔️ Iceland]]") },
      { at: 6, note: "today", pick: "Book flights" },
      { at: 7.2, note: "today", move: true, ui: { keys: "⌘E" }, text: (was) => {
        const [flights] = was.match(/- \[ \] Book.*\n/);
        return was.replace(flights, "").replace("- [ ] Call home\n", `- [ ] Call home\n${flights}`);
      } },
      { at: 9.6, note: "today", drag: "Send the investor update", above: "Reply to Acme", takes: 1.6 },
    ],
  },

  /** A journal, the same day in other years with its photos, and a calendar of all of them. */
  days: {
    size: [620, 700],
    length: 28,
    still: 11,
    notes: {
      today: { folder: "Journal", title: "Today", text: `# {weekday:0} at 07:40, at home

Coffee on the balcony, sun already on the wall.
` },
      past: { folder: "Journal", title: "{day:-365}", past: true, text: `# {weekday:-365} at 21:44, in New York

Fifth day here, and I have stopped checking the map. We walked up from the Village, got lost in Times Square, and caught a show. Then we sat by the lawn in Bryant Park.

![](/photos/brownstone.jpg)
![](/photos/square.jpg)
![](/photos/park.jpg)
![](/photos/skyline.jpg)
![](/photos/theater.jpg)

Idea for [[Onboarding]], written on a coffee receipt: show one thing, then get out of the way.
` },
      yesterday: { folder: "Journal", title: "Yesterday", past: true, text: `# {weekday:-1} at 23:10, at home

Long day, good one. The new onboarding tested well with everybody but my father, who found two bugs and a typo.

Things I want to remember:

- Ana laughing at her own demo
- The first message from a team in Japan
- Rain on the skylight during the call
` },
      work: { ...today, text: TODAY },
    },
    ui: { tabs: ["today"], active: "today", single: true, status: { today: "↺ {year:-365}" } },
    steps: [
      { at: 1, note: "today", caret: "on the wall.", type: " Nobody up yet but the swifts, and me with one good idea about the launch.", ui: { status: {} } },
      { at: 2.4, ui: { quiet: true } },
      { at: 8.4, ui: { quiet: false, status: { today: "↺ {year:-365}" } } },
      { at: 9.4, point: ".pane.active .status", ui: { preview: "past" } },
      { at: 12, scroll: ["past", 150] },
      { at: 15.4, ui: { palette: { kind: "calendar", folder: "Journal", query: "", rows: [], selected: 0 }, preview: "today", keys: "⌘⇧C" } },
      { at: 17, ui: { select: -1, preview: "yesterday", keys: "←" } },
      { at: 18.4, ui: { select: 0, preview: "today", keys: "→" } },
      { at: 19.8, ui: { select: -1, preview: "yesterday", keys: "←" } },
      { at: 21.4, point: ".calendar .folders u", ui: { palette: { kind: "calendar", folder: "Daily", query: "", rows: [], selected: -1 } } },
      { at: 22.8, ui: { select: 0, preview: "work", keys: "→" } },
      { at: 25.4, ui: { palette: null, keys: "↩" } },
    ],
  },

  /** Anywhere without a sidebar: a note by its letters, a command, a folder, and back. */
  keys: {
    size: [700, 640],
    length: 20,
    still: 11.4,
    notes: {
      today: { ...today, text: TODAY },
      launch: { ...launch, text: LAUNCH },
      bugs: { ...bugs, text: BUGS },
    },
    ui: { tabs: ["today"], active: "today", single: true },
    steps: [
      { at: 1.2, ui: { palette: list("Search notes", notes, { section: "Recent" }), keys: "⌘O" } },
      { at: 2.6, ask: "lau", rows: notes, preview: "launch" },
      { at: 4.6, ui: { palette: null, keys: "↩" } },
      { at: 6, ui: { palette: list("Command", commands), keys: "⌘P" } },
      { at: 7, ask: "fold", rows: commands },
      { at: 8.4, note: "launch", run: "note.foldAll", ui: { palette: null, keys: "↩" } },
      { at: 10.2, ui: { palette: list("Folder or note", orbit, { query: "Orbit/", hangs: true, selected: 1 }), keys: "⌘L" } },
      { at: 12, ask: "bu", folder: "Orbit/", rows: orbit, preview: "bugs" },
      { at: 14, ui: { palette: null, keys: "↩" } },
      { at: 16.4, ui: { preview: "launch", keys: "⌘[" } },
    ],
  },

  /** Jay knows what is open: it files an inbox into it, then edits a post by suggesting. */
  jay: {
    size: [960, 700],
    length: 30,
    still: 17.8,
    notes: {
      no: { folder: "Writing", title: "On saying no", text: `# On saying no

Every feature is a promise to look after it. In the third year the list gets long, and it is at that point in time that you find out which ones nobody opens.

We removed eleven last spring. Support had its quietest month since we started.

What we say instead of no: *not yet, and here is why*.
` },
      inbox: { folder: "", title: "Inbox", text: `# Inbox

- Pasting a table crashes, says Marc
- Invoices show the wrong month
- 14:30 something?
- The domain renews in March
` },
      bugs: { ...bugs, text: BUGS },
    },
    ui: { tabs: ["no", "inbox", "bugs"], active: "inbox", single: false },
    steps: [
      { at: 1.2, ui: { chat: { lines: [], field: "" }, keys: "⌘J" } },
      { at: 2, asks: "Move the bugs to Bugs" },
      { at: 4.8, doing: "Reading the open notes" },
      { at: 6.4, doing: "Moving two lines" },
      { at: 6.5, ui: { look: "bugs" } },
      { at: 7, note: "bugs", agent: "\n- [ ] Pasting a table crashes, says Marc\n- [ ] Invoices show the wrong month", after: "Two alerts for one outage" },
      { at: 7.05, note: "inbox", text: (was) => was.replace("- Pasting a table crashes, says Marc\n- Invoices show the wrong month\n", "") },
      { at: 8.2, doing: "" },
      { at: 8.4, answer: "Both are in Bugs. The other two lines stay, as neither is a bug." },
      { at: 11.4, ui: { look: "no" } },
      { at: 11.6, asks: "Now edit my post" },
      { at: 13.8, doing: "Reading On saying no" },
      { at: 15.4, note: "no", agent: (was) => was.replace("it is at that point in time that", "{~~it is at that point in time that~>that's when~~}").replace("Support had", "{++Nobody noticed. ++}Support had") },
      { at: 15.8, doing: "" },
      { at: 16, answer: "I left two suggestions in it." },
      { at: 18.6, ui: { chat: null, active: "no", keys: "esc" } },
      { at: 19.6, point: '[data-note="no"] .bytes-deletion', ui: { popover: { by: "Jay", text: "Six words fewer, same thought.", change: "Replace “it is at that point in time that” with “that's when”" } } },
      { at: 22.2, point: ".popover .accept", ui: { popover: null } },
      { at: 22.25, note: "no", caret: "gets long, and ", run: "review.accept" },
      { at: 24.4, point: '[data-note="no"] .bytes-addition', ui: { popover: { by: "Jay", text: "A beat before the last line?", change: "Add “Nobody noticed. ”" } } },
      { at: 27, point: ".popover .reject", ui: { popover: null } },
      { at: 27.05, note: "no", caret: "eleven last spring. ", run: "review.reject" },
    ],
  },

  /** An iPhone by its gestures and the bar over its keyboard: swipe a row, pull to search, type, swipe back. */
  phone: {
    length: 26.6,
    still: 14,
    notes: { today: { ...today, text: TODAY } },
    phone: ["today"],
    ui: { tabs: [], active: "today", home: true, count: "3 of 5" },
    steps: [
      { at: 1.4, tap: ".home .pin", moves: [-170, 0, 0.6], ui: { swiped: true } },
      { at: 3.6, tap: ".home .pin", moves: [170, 0, 0.5], ui: { swiped: false } },
      { at: 5, tap: ".home .search", moves: [0, 120, 0.8], ui: { pulled: true } },
      { at: 5.9, ui: { pulled: false, keyboard: true, sheet: list("Search notes", notes.slice(1), { section: "Recent" }) } },
      { at: 6.9, on: "phone", ask: "tod", rows: notes },
      { at: 8.4, tap: ".palette li", ui: { sheet: null, home: false, keyboard: false } },
      { at: 10, note: "today", on: "phone", tap: "Reply to Acme", caret: "Reply to Acme about the pilot", ui: { keyboard: true } },
      { at: 11, note: "today", on: "phone", key: "Enter", tap: "#return" },
      { at: 11.6, note: "today", on: "phone", type: "Send Marc the deck", slow: 1.5 },
      { at: 14.2, note: "today", on: "phone", tap: "Sync is down", caret: "down to 40", ui: { text: true } },
      { at: 15.8, note: "today", on: "phone", tap: "#bold", run: "format.bold" },
      { at: 17.8, tap: "#hide", ui: { keyboard: false } },
      { at: 17.9, note: "today", on: "phone", caret: "on Thursday" },
      { at: 19, note: "today", on: "phone", tick: "Reply to Acme" },
      { at: 20.6, note: "today", on: "phone", tick: "Send Marc the deck" },
      { at: 22.6, tap: ".edge", moves: [300, 0, 0.7], ui: { home: true, count: "5 of 6" } },
    ],
  },
};
