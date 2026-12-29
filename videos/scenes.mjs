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
 *   sync          when the other device shows it
 *   ui            what changes in the window: tabs, active, single, palette, popover, theme, keys, status
 *   ask           letters typed in the open palette, after its `folder`, the rows left at each, and the note it previews
 *   ask Jay       asks: typed in the chat's field; doing: what it is at; answer: what it says
 *   drag          a task dragged above another, over `takes` seconds
 *   point, tap    where the pointer clicks on the Mac, or a finger on the iPhone
 *   scroll        a note scrolled to that many points
 *
 * A scene's `size` is its window's, whatever it shows: cards that don't fit it scroll, as in the app.
 * A note marked `past` is a day gone by, whose finished tasks stay in sight.
 *
 * The editor's clock is stopped on DAY, so `day(3)` is always three days on; the page shows the visitor's
 * own dates in their place.
 */

export const DAY = "2031-07-02";
export const day = (n) => new Date(Date.parse(DAY) + n * 864e5).toISOString().slice(0, 10);

const today = { folder: "Daily", title: "Today" };
const yesterday = { folder: "Daily", title: "Yesterday", past: true };
const files = { folder: "Writing", title: "Why plain files" };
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
const themes = ["Bytes", "Rose Pine Dawn", "Everforest", "Catppuccin Latte"].map((name) => row(name, ""));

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
const FILES = `# Why plain files

Every app I loved has shut down at least once, and taken my notes with it.

{~~It was at that point in time that I understood~>That's when I saw~~} that a format outlives a company. I can still open a text file from 1996.

## What I moved over
- Nine years of journals
- Every meeting since the first office
- The list of names we didn't use
`;
const YESTERDAY = `# ${day(-1)}

- [x] Ship build 214
- [x] Interview with a designer
- [ ] Send the investor update
- [ ] Reproduce the sync bug [[🐝 Bugs]]
- [ ] Book flights [[🏔️ Iceland]]

## Evening
Long day, good one. The new onboarding tested well with everybody but my father.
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

export const SCENES = {
  /** Editing, tasks, one full note, AI, themes: a morning in Bytes, on a Mac and an iPhone. */
  main: {
    size: [680, 800],
    length: 43.5,
    still: 11.4,
    notes: {
      yesterday: { ...yesterday, text: YESTERDAY },
      today: { ...today, text: TODAY },
      files: { ...files, text: FILES },
      launch: { ...launch, text: LAUNCH },
    },
    phone: "today",
    ui: { tabs: ["yesterday", "today", "files"], active: "today", single: true, status: { today: "→ 3" } },
    steps: [
      { at: 1, note: "today", caret: "Reply to Acme about the pilot", key: "Enter" },
      { at: 1.4, note: "today", type: "Draft the post for " },
      { at: 3.2, note: "today", link: "la", rows: notes, sync: 5.4 },
      { at: 5.9, note: "today", caret: "on Thursday" },

      { at: 6.6, point: ".switch", ui: { single: false, keys: "⌘⇧↩" } },
      { at: 8.6, point: ".pane.active .status", ui: { palette: list("Roll Over Tasks", [
        row("Send the investor update", "", { checked: true }),
        row("Reproduce the sync bug", "", { checked: true }),
        row("Book flights", "", { checked: true }),
      ], { action: "Roll Over Tasks (3) ⌘↩" }) } },
      { at: 10.1, point: ".palette li:nth-child(2)", ui: { palette: list("Roll Over Tasks", [
        row("Send the investor update", "", { checked: true }),
        row("Reproduce the sync bug", "", { checked: false }),
        row("Book flights", "", { checked: true }),
      ], { action: "Roll Over Tasks (2) ⌘↩", selected: 1 }) } },
      { at: 11.5, point: ".palette .action", ui: { palette: null, status: {} } },
      { at: 11.52, note: "yesterday", text: YESTERDAY.replace("[ ] Send", "[>] Send").replace("[ ] Book", "[>] Book") },
      { at: 11.52, note: "today", text: (was) => was.replace("[[Pricing]]", "[[Pricing]]\n- [ ] Send the investor update\n- [ ] Book flights [[🏔️ Iceland]]"), sync: 12.2 },

      { at: 13.4, note: "today", on: "phone", tick: "Reply to Acme", sync: 13.9 },

      { at: 15, point: '.tab[data-note="files"]', ui: { active: "files" } },
      { at: 16.4, point: '.pane[data-note="files"] .bytes-deletion', ui: { popover: { by: "Jay", text: "Half the words, and it sounds like you.", change: "Replace “It was at that point in time that I understood” with “That's when I saw”" } } },
      { at: 18.4, point: ".popover .accept", ui: { popover: null } },
      { at: 18.45, note: "files", caret: "that a format", back: 20, run: "review.accept" },

      { at: 20, point: ".switch", ui: { single: true, keys: "⌘⇧↩" } },
      { at: 21.4, ui: { palette: list("Search notes", notes, { section: "Recent" }), keys: "⌘O" } },
      { at: 22.4, ask: "lau", rows: notes, preview: "launch" },
      { at: 24.2, ui: { palette: null, keys: "↩" } },
      { at: 25.2, note: "launch", tick: "Import from CSV" },
      { at: 27.4, note: "launch", line: "Must have", run: "note.fold", ui: { keys: "⌥⌘←" } },
      { at: 28.8, note: "launch", run: "note.unfold", ui: { keys: "⌥⌘→" } },

      { at: 30, ui: { palette: list("Command", commands), keys: "⌘P" } },
      { at: 30.8, ask: "theme", rows: commands },
      { at: 32.2, ui: { palette: list("Light Theme", themes, { checked: 0 }), keys: "↩" } },
      { at: 33, ui: { select: 1, theme: "Rose Pine Dawn", keys: "↓" } },
      { at: 34, ui: { select: 2, theme: "Everforest" } },
      { at: 35, ui: { select: 3, theme: "Catppuccin Latte" } },
      { at: 36, ui: { select: 2, theme: "Everforest", keys: "↑" } },
      { at: 37, ui: { palette: null, keys: "↩" } },
      { at: 38.4, point: ".switch", ui: { single: false, keys: "⌘⇧↩" } },
      { at: 40.2, note: "today", on: "phone", tick: "Draft the post", sync: 40.7 },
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

  /** Markdown drawn as it is typed, and a note linked by three letters of its name. */
  edit: {
    size: [600, 480],
    length: 20,
    still: 18.5,
    notes: { post: { folder: "Writing", title: "Launch post", text: "# Launch post\n\n" } },
    ui: { tabs: ["post"], active: "post", single: true },
    steps: [
      { at: 0.8, note: "post", caret: "post\n\n", type: "A status page is for **bad days**." },
      { at: 5, note: "post", key: "Enter" },
      { at: 5.3, note: "post", key: "Enter" },
      { at: 5.6, note: "post", type: "[] Open with a number from " },
      { at: 8.4, note: "post", link: "met", rows: notes },
      { at: 11.4, note: "post", key: "Enter" },
      { at: 11.8, note: "post", type: "Ask the Tokyo team for a quote" },
      { at: 15, note: "post", key: "Enter" },
      { at: 15.4, note: "post", type: "Under 200 words" },
    ],
  },

  /** One note, or all of them side by side. */
  panes: {
    size: [760, 620],
    length: 15,
    still: 3.4,
    notes: { roadmap: { ...roadmap, text: ROADMAP }, bugs: { ...bugs, text: BUGS }, books: { ...books, text: BOOKS } },
    ui: { tabs: ["roadmap", "bugs", "books"], active: "bugs", single: true },
    steps: [
      { at: 2, point: ".switch", ui: { single: false, keys: "⌘⇧↩" } },
      { at: 4.4, point: '.tab[data-note="books"]', ui: { active: "books" } },
      { at: 6.4, point: '.tab[data-note="roadmap"]', ui: { active: "roadmap" } },
      { at: 8.6, point: ".switch", ui: { single: true, keys: "⌘⇧↩" } },
      { at: 10.4, point: '.tab[data-note="books"]', ui: { active: "books" } },
      { at: 12.4, point: '.tab[data-note="bugs"]', ui: { active: "bugs" } },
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
- [ ] Kick-off call with Ana
- [x] Demo for the whole team
- [x] Agree on a price

## What they need
- Single sign-on before anything else
- One invoice a year
- A person to call, not a form
` },
      then: { folder: "Daily", title: "{day:3}", text: `# ${day(3)}

- [ ] Prepare the board update [[Board update]]
- [ ] Dentist, 16:00

## Notes
` },
    },
    ui: { tabs: ["acme", "then"], active: "acme", single: false },
    steps: [
      { at: 1.4, note: "acme", pick: "Send the contract" },
      { at: 2.4, ui: { palette: { kind: "when", query: "", rows: [], selected: 0 }, keys: "⌘R" } },
      { at: 4.2, ask: "+3" },
      { at: 6.6, ui: { palette: null, keys: "↩" } },
      { at: 6.65, note: "acme", text: (was) => was.replace("the contract\n- [ ] Kick", `the contract [[${day(3)}]]\n- [ ] Kick`) },
      { at: 7, note: "then", text: (was) => was.replace("16:00", "16:00\n- [ ] Send the contract [[Acme pilot]]") },
      { at: 10, note: "then", tick: "Send the contract", ui: { active: "then" } },
      { at: 10.35, note: "acme", text: (was) => was.replace("[ ] Send", "[x] Send") },
      { at: 11.35, note: "acme", move: true, text: (was) => {
        const [sent] = was.match(/- \[x\] Send.*\n/);
        return was.replace(sent, "").replace("- [x] Demo", `${sent}- [x] Demo`);
      } },
    ],
  },

  /** An editor, not an author: suggestions to accept or reject, and an agent's words in its own colour. */
  review: {
    size: [520, 560],
    length: 17,
    still: 3,
    notes: { no: { folder: "Writing", title: "On saying no", agent: ["that's when", "Nobody noticed."], text: `# On saying no

Every feature is a promise to look after it. In the third year the list gets long, and {~~it is at that point in time that~>that's when~~} you find out which ones nobody opens.

We removed eleven last spring. {++Nobody noticed. ++}Support had its quietest month since we started.

What we say instead of no: *not yet, and here is why*.
` } },
    ui: { tabs: ["no"], active: "no", single: true },
    steps: [
      { at: 2, point: ".bytes-deletion", ui: { popover: { by: "Jay", text: "Six words fewer, same thought.", change: "Replace “it is at that point in time that” with “that's when”" } } },
      { at: 5, point: ".popover .accept", ui: { popover: null } },
      { at: 5.05, note: "no", caret: "gets long, and ", run: "review.accept" },
      { at: 8, point: ".bytes-addition", ui: { popover: { by: "Jay", text: "A beat before the last line?", change: "Add “Nobody noticed. ”" } } },
      { at: 11.4, point: ".popover .reject", ui: { popover: null } },
      { at: 11.45, note: "no", caret: "eleven last spring. ", run: "review.reject" },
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
    still: 12.4,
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

  /** Jay knows what is open, and files an inbox into it. */
  jay: {
    size: [1080, 640],
    length: 20,
    still: 12.5,
    notes: {
      inbox: { folder: "", title: "Inbox", text: `# Inbox

- Pasting a table crashes, says Marc
- Influence, by Cialdini
- 14:30 something?
- The domain renews in March
` },
      bugs: { ...bugs, text: BUGS },
      books: { ...books, text: BOOKS },
    },
    ui: { tabs: ["inbox", "bugs", "books"], active: "inbox", single: false },
    steps: [
      { at: 1.2, ui: { chat: { lines: [], field: "" }, keys: "⌘J" } },
      { at: 2.2, asks: "File my inbox into the notes I have open" },
      { at: 5.6, doing: "Reading the open notes" },
      { at: 7.4, doing: "Filing two lines" },
      { at: 7.5, ui: { look: "bugs" } },
      { at: 8, note: "bugs", agent: "\n- [ ] Pasting a table crashes, says Marc", after: "Two alerts for one outage" },
      { at: 8.05, note: "inbox", text: (was) => was.replace("- Pasting a table crashes, says Marc\n", "") },
      { at: 8.7, ui: { look: "books" } },
      { at: 9, note: "books", agent: "\n- [ ] Influence, by Cialdini", after: "Thinking, Fast and Slow" },
      { at: 9.05, note: "inbox", text: (was) => was.replace("- Influence, by Cialdini\n", "") },
      { at: 10, doing: "" },
      { at: 10.2, answer: "The crash is in Bugs and the book in Books. I left “14:30 something?” and the domain, as neither fits an open note." },
      { at: 16, ui: { chat: null, keys: "esc" } },
    ],
  },

  /** An iPhone by its gestures: swipe a row, pull to search, swipe back. */
  phone: {
    length: 24,
    still: 14,
    notes: { today: { ...today, text: TODAY } },
    phone: "today",
    ui: { tabs: [], active: "today", home: true, count: "3 of 5" },
    steps: [
      { at: 1.4, tap: ".home .pin", moves: [-170, 0, 0.6], ui: { swiped: true } },
      { at: 3.6, tap: ".home .pin", moves: [170, 0, 0.5], ui: { swiped: false } },
      { at: 5, tap: ".home .search", moves: [0, 120, 0.8], ui: { pulled: true } },
      { at: 5.9, ui: { pulled: false, keyboard: true, palette: list("Search notes", notes.slice(1), { section: "Recent" }) } },
      { at: 6.9, ask: "tod", rows: notes },
      { at: 8.4, tap: ".palette li", ui: { palette: null, home: false, keyboard: false } },
      { at: 10, note: "today", on: "phone", tap: "Reply to Acme", caret: "Reply to Acme about the pilot", ui: { keyboard: true } },
      { at: 11, note: "today", on: "phone", key: "Enter", tap: "#return" },
      { at: 11.6, note: "today", on: "phone", type: "Send Marc the deck", slow: 1.5 },
      { at: 15.2, tap: "#hide", ui: { keyboard: false } },
      { at: 15.3, note: "today", on: "phone", caret: "on Thursday" },
      { at: 16.4, note: "today", on: "phone", tick: "Reply to Acme" },
      { at: 18, note: "today", on: "phone", tick: "Send Marc the deck" },
      { at: 20, tap: ".edge", moves: [300, 0, 0.7], ui: { home: true, count: "5 of 6" } },
    ],
  },

  /** The bar over the keyboard: bold for text, and on a task its notes, a day and the evening. */
  format: {
    length: 17,
    still: 11.6,
    notes: { call: { folder: "Meetings", title: "Acme call", text: `# Acme call

Forty seats, if we can start in March. They want one invoice a year and a person to call.

Send Ana the contract
` } },
    phone: "call",
    ui: { tabs: [], active: "call", keyboard: true, text: true },
    steps: [
      { at: 1.4, note: "call", on: "phone", tap: "Forty seats", caret: "start in Mar" },
      { at: 3, note: "call", on: "phone", tap: "#bold", run: "format.bold" },
      { at: 5, note: "call", on: "phone", tap: "Send Ana", caret: "Ana the contract" },
      { at: 6.6, note: "call", on: "phone", tap: "#task", run: "format.task", ui: { text: false } },
      { at: 8.4, note: "call", on: "phone", tap: "#notes", run: "task.addNotes" },
      { at: 9, note: "call", on: "phone", type: "Hers is the old one", slow: 1.4 },
    ],
  },

  /** Something found elsewhere, shared into the folder. */
  share: {
    length: 13,
    still: 5.6,
    notes: { found: { folder: "Inbox", title: "Five days in New York", text: `# Five days in New York

https://slowroads.example/new-york
` } },
    phone: "found",
    ui: { tabs: [], active: "found", web: true },
    steps: [
      { at: 1.8, tap: ".web .share", ui: { sheet: true } },
      { at: 4, tap: ".sheet .bytes", ui: { sheet: false, compose: true } },
      { at: 6.6, tap: ".compose .save", ui: { compose: false } },
      { at: 7.6, ui: { web: false } },
    ],
  },
};
