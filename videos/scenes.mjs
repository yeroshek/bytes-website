/**
 * What happens in each scene on the page, in seconds. videos/notes.mjs plays the notes in Bytes' own editor;
 * site/src/scenes/ draws the window round them.
 *
 * A step has a time (`at`) and any of:
 *   note, on      the note it edits and the device it is typed on ("mac" unless said)
 *   caret, line   the caret after that text, or in the line that has it, first
 *   key, type, run, text   keys, letters, an editor command, or a new text
 *   tick          a click on that task's box
 *   sync          when the other device shows it
 *   ui            what changes in the window: tabs, active, single, palette, popover, theme, keys, status
 *   ask           letters typed in the open palette, the rows left at each, and the note it previews
 *   shell, out    a command typed in the terminal, and a line it prints
 *   ask Jay       asks: typed in the chat's field; doing: what it is at; answer: what it says
 *   drag          a task dragged above another, over `takes` seconds
 *   point, tap    where the pointer clicks on the Mac, or a finger on the iPhone
 *   scroll        a note scrolled to that many points
 *
 * The editor's clock is stopped on DAY, so `day(3)` is always three days on; the page shows the visitor's
 * own dates in their place.
 */

export const DAY = "2031-07-02";
export const day = (n) => new Date(Date.parse(DAY) + n * 864e5).toISOString().slice(0, 10);

const today = { folder: "Daily", title: "Today" };
const yesterday = { folder: "Daily", title: "Yesterday" };
const walking = { folder: "Writing", title: "On keeping notes" };
const valencia = { folder: "Trips", title: "Valencia" };

const list = (prompt, rows, more = {}) => ({ kind: "list", prompt, query: "", rows, selected: 0, ...more });
const row = (title, right, more = {}) => ({ title, right, ...more });

const notes = [
  row("Today", "Daily"),
  row("On keeping notes", "Writing"),
  row("Reading list", ""),
  row("Yesterday", "Daily"),
  row("Valencia", "Trips"),
  row("Sunday paella", "Recipes"),
  row("Spanish words", "Learning"),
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
const formats = [
  row("Bold", "⌘B"),
  row("Bullet List", "⌘⇧8"),
  row("Code Block", ""),
  row("Heading 1", "⌘⌥1"),
  row("Heading 2", "⌘⌥2"),
  row("Horizontal Rule", ""),
  row("Quote", ""),
  row("Table", ""),
];
const themes = ["Bytes", "Rose Pine Dawn", "Everforest", "Catppuccin Latte"].map((name) => row(name, ""));

const TRIP = `# Valencia

Four days, one suitcase.

| Day | Plan | Euros |
| --- | --- | --- |
| Fri | Train, tapas in Ruzafa | 48 |
| Sat | Turia gardens, paella | 35 |
| Sun | Beach until late | 12 |

## To pack

- [x] Passport
- [ ] Sunscreen
- [ ] Swimsuit

## Words to learn

- la playa: the beach
- la cuenta: the bill
`;
const PAPER = `# On keeping notes

A notebook is the only app I never had to migrate.

{~~It was at that point in time that I understood~>That's when I saw~~} why Marc keeps his in a drawer, all thirty of them.

> Paper has one feature: it is still there.

Then I tried to find the page about Lisbon.
`;
const YESTERDAY = `# ${day(-1)}

- [x] Water the plants
- [ ] Book train to Valencia
- [ ] Renew passport
- [ ] Call grandma

Slow morning. Rain until noon, then the whole city went outside at once.
`;
const TODAY = `# ${day(0)}

- [x] Morning run
- [ ] Send Ana the draft

Lunch with Marc. He swears by paper notebooks: nothing to migrate, nothing to sync.
`;

export const SCENES = {
  /** Editing, tasks, one full note, AI, themes: a morning in Bytes, on a Mac and an iPhone. */
  main: {
    size: [1060, 660],
    length: 42.5,
    still: 9.4,
    notes: {
      yesterday: { ...yesterday, text: YESTERDAY },
      today: { ...today, text: TODAY },
      walking: { ...walking, text: PAPER },
      valencia: { ...valencia, text: TRIP },
    },
    phone: "today",
    ui: { tabs: ["yesterday", "today", "walking"], active: "today", single: true, status: { today: "→ 3" } },
    steps: [
      { at: 1.2, note: "today", caret: "Send Ana the draft", key: "Enter" },
      { at: 1.6, note: "today", type: "Buy coffee beans", sync: 3.4 },

      { at: 4.6, point: ".switch", ui: { single: false, keys: "⌘⇧↩" } },
      { at: 6.6, point: ".pane.active .status", ui: { palette: list("Roll Over Tasks", [
        row("Book train to Valencia", "", { checked: true }),
        row("Renew passport", "", { checked: true }),
        row("Call grandma", "", { checked: true }),
      ], { action: "Roll Over Tasks (3) ⌘↩" }) } },
      { at: 8.1, point: ".palette li:nth-child(2)", ui: { palette: list("Roll Over Tasks", [
        row("Book train to Valencia", "", { checked: true }),
        row("Renew passport", "", { checked: false }),
        row("Call grandma", "", { checked: true }),
      ], { action: "Roll Over Tasks (2) ⌘↩", selected: 1 }) } },
      { at: 9.5, point: ".palette .action", ui: { palette: null, status: {} } },
      { at: 9.52, note: "yesterday", text: YESTERDAY.replace("[ ] Book", "[>] Book").replace("[ ] Call", "[>] Call") },
      { at: 9.52, note: "today", text: (was) => was.replace("coffee beans", "coffee beans\n- [ ] Book train to Valencia\n- [ ] Call grandma"), sync: 10.2 },

      { at: 11.6, note: "today", on: "phone", tick: "Send Ana the draft", sync: 12.1 },

      { at: 13.8, point: '.pane[data-note="walking"] .bytes-deletion', ui: { active: "walking", popover: { by: "Jay", text: "Half the words, and it sounds like you.", change: "Replace “It was at that point in time that I understood” with “That's when I saw”" } } },
      { at: 16, point: ".popover .accept", ui: { popover: null } },
      { at: 16.05, note: "walking", caret: "Marc keeps", back: 40, run: "review.accept" },

      { at: 17.8, point: ".switch", ui: { single: true, keys: "⌘⇧↩" } },
      { at: 19.2, ui: { palette: list("Search notes", notes, { section: "Recent" }), keys: "⌘O" } },
      { at: 20, ask: "val", rows: notes, preview: "valencia" },
      { at: 21.6, ui: { palette: null, keys: "↩" } },
      { at: 22.2, scroll: ["valencia", 190] },
      { at: 22.8, note: "valencia", caret: "la cuenta: the bill", key: "Enter" },
      { at: 23.1, note: "valencia", type: "el tren: the train" },
      { at: 25.2, scroll: ["valencia", 0] },
      { at: 25.7, note: "valencia", line: "To pack", run: "note.fold", ui: { keys: "⌥⌘←" } },
      { at: 27.1, note: "valencia", run: "note.unfold", ui: { keys: "⌥⌘→" } },

      { at: 28.4, ui: { palette: list("Command", commands), keys: "⌘P" } },
      { at: 29.2, ask: "theme", rows: commands },
      { at: 30.6, ui: { palette: list("Light Theme", themes, { checked: 0 }), keys: "↩" } },
      { at: 31.4, ui: { select: 1, theme: "Rose Pine Dawn", keys: "↓" } },
      { at: 32.4, ui: { select: 2, theme: "Everforest" } },
      { at: 33.4, ui: { select: 3, theme: "Catppuccin Latte" } },
      { at: 34.4, ui: { select: 2, theme: "Everforest", keys: "↑" } },
      { at: 35.4, ui: { palette: null, keys: "↩" } },
      { at: 37, point: ".switch", ui: { single: false, keys: "⌘⇧↩" } },
      { at: 39.4, note: "today", on: "phone", tick: "Buy coffee beans", sync: 39.9 },
    ],
  },

  /** Markdown drawn as it is typed, and ⌘/ for what the fingers forgot. */
  edit: {
    size: [600, 440],
    length: 17,
    still: 15,
    notes: { paella: { folder: "Recipes", title: "Sunday paella", text: "# Sunday paella\n\n" } },
    ui: { tabs: ["paella"], active: "paella", single: true },
    steps: [
      { at: 0.8, note: "paella", caret: "paella\n\n", type: "Rice, **saffron** and *patience*." },
      { at: 5, note: "paella", key: "Enter" },
      { at: 5.3, note: "paella", key: "Enter" },
      { at: 5.6, note: "paella", type: "[] Ask Marc for his pan" },
      { at: 8.2, note: "paella", key: "Enter" },
      { at: 8.5, note: "paella", key: "Backspace" },
      { at: 8.8, note: "paella", key: "Enter" },
      { at: 9.1, note: "paella", type: "Never stir it, says his mother." },
      { at: 12.4, note: "paella", run: "format.quote", ui: {} },
    ],
  },

  /** One note, or all of them side by side. */
  panes: {
    size: [960, 560],
    length: 15,
    still: 3.4,
    notes: {
      valencia: { ...valencia, text: TRIP },
      words: { folder: "Learning", title: "Spanish words", text: `# Spanish words

- la mesa: the table
- la ventana: the window
- el puente: the bridge, and a long weekend
- la sobremesa: staying at the table after the food is gone

English needs nine words for that last one.
` },
      reading: { folder: "", title: "Reading list", text: `# Reading list

- [ ] The Shadow of the Wind
- [ ] How to Do Nothing
- [x] Exhalation
- [x] The Left Hand of Darkness

> We read to know we are not alone.
` },
    },
    ui: { tabs: ["valencia", "words", "reading"], active: "words", single: true },
    steps: [
      { at: 2, point: ".switch", ui: { single: false, keys: "⌘⇧↩" } },
      { at: 4.6, point: '.pane[data-note="valencia"] .cm-line:nth-child(3)', ui: { active: "valencia" } },
      { at: 6.6, point: ".switch", ui: { single: true, keys: "⌘⇧↩" } },
      { at: 8.6, point: '.tab[data-note="reading"]', ui: { active: "reading" } },
      { at: 10.6, point: '.tab[data-note="words"]', ui: { active: "words" } },
      { at: 12.6, point: ".switch", ui: { single: false, keys: "⌘⇧↩" } },
    ],
  },

  /** Tasks that hold notes and a checklist, moved with the keyboard. */
  tasks: {
    size: [600, 440],
    length: 16,
    still: 6,
    notes: { hall: { folder: "Home", title: "Hallway", text: `# Hallway

- [ ] Paint the hallway
    Two coats, windows open.
    - [x] Pick the colour
    - [ ] Tape the edges
    - [ ] Move the shelf
- [ ] Hang the mirror
- [ ] Fix the lamp
- [ ] Return the ladder
` } },
    ui: { tabs: ["hall"], active: "hall", single: true },
    steps: [
      { at: 1.6, note: "hall", line: "Paint the hallway", run: "note.unfold", ui: { keys: "⌥⌘→" } },
      { at: 3.4, note: "hall", tick: "Tape the edges" },
      { at: 5, note: "hall", tick: "Move the shelf" },
      { at: 6.8, note: "hall", line: "Paint the hallway", run: "note.fold", ui: { keys: "⌥⌘←" } },
      { at: 9, note: "hall", drag: "Return the ladder", above: "Hang the mirror", takes: 1.5 },
      { at: 12, note: "hall", line: "Return the ladder", key: "Space", ui: {} },
      { at: 12.3, note: "hall", key: "ControlOrMeta+.", ui: { keys: "⌘." } },
    ],
  },

  /** A day in a few letters; the task shows in that day's note, and is one task in both. */
  schedule: {
    size: [900, 620],
    length: 15,
    still: 6.4,
    notes: {
      trip: { ...valencia, text: `# Valencia

Four days, one suitcase.

- [x] Find a room near the market
- [ ] Buy train tickets
- [ ] Table for paella on Sunday

Ask Marc about the pan.
` },
      then: { folder: "Daily", title: "{day:3}", text: `# ${day(3)}

- [ ] Return library books
` },
    },
    ui: { tabs: ["trip", "then"], active: "trip", single: false },
    steps: [
      { at: 1.4, note: "trip", caret: "Buy train tickets" },
      { at: 2.4, ui: { palette: { kind: "when", query: "", rows: [], selected: 0 }, keys: "⌘R" } },
      { at: 4.2, ask: "+3" },
      { at: 6.6, ui: { palette: null, keys: "↩" } },
      { at: 6.65, note: "trip", text: (was) => was.replace("train tickets", `train tickets [[${day(3)}]]`) },
      { at: 7, note: "then", text: (was) => was.replace("library books", "library books\n- [ ] Buy train tickets [[Valencia]]") },
      { at: 10, note: "then", tick: "Buy train tickets", ui: { active: "then" } },
      { at: 10.35, note: "trip", text: (was) => was.replace("[ ] Buy", "[x] Buy") },
    ],
  },

  /** Frontmatter, a table, code and a comment, all in one note. */
  note: {
    size: [600, 440],
    length: 17,
    still: 3,
    notes: { cafe: { folder: "Work", title: "Café numbers", text: `---
status: draft
tags: [work, café]
---
# Café numbers

| Month | Cups | Euros |
| --- | --- | --- |
| October | 1,840 | 4,968 |
| November | 2,105 | 5,683 |

{==December will beat both.==}{>>@ana Because of the market?<<}{>>@marc And the cold.<<}

\`\`\`js
const price = 2.7;
const cups = (euros) => euros / price;
\`\`\`

- [ ] Ask for the December numbers
- [ ] Order more oat milk
` } },
    ui: { tabs: ["cafe"], active: "cafe", single: true },
    steps: [
      { at: 2, note: "cafe", caret: "5,683", ui: {} },
      { at: 2.4, note: "cafe", key: "Tab" },
      { at: 2.8, note: "cafe", type: "December\t2,390\t6,453" },
      { at: 6.4, scroll: ["cafe", 170] },
      { at: 8.4, point: ".bytes-highlight", ui: { popover: { comments: [["Ana", "Because of the market?"], ["Marc", "And the cold."]] } } },
      { at: 11, point: ".popover .accept", ui: { popover: null } },
      { at: 11.05, note: "cafe", caret: "December will", run: "review.resolve" },
      { at: 12.6, scroll: ["cafe", 330] },
    ],
  },

  /** An editor, not an author: suggestions to accept or reject, and an agent's words in its own colour. */
  review: {
    size: [600, 440],
    length: 17,
    still: 3,
    notes: { walk: { folder: "Writing", title: "On walking", agent: ["that's when", "The city does the editing."], text: `# On walking

I think best on foot. Past the second kilometre the noise drops, and {~~it is at that point in time that~>that's when~~} the sentence I couldn't find at the desk turns up.

I never carry a notebook. {++The city does the editing. ++}If it is still with me at the front door, it was worth writing down.
` } },
    ui: { tabs: ["walk"], active: "walk", single: true },
    steps: [
      { at: 2, point: ".bytes-deletion", ui: { popover: { by: "Jay", text: "Six words fewer, same thought.", change: "Replace “it is at that point in time that” with “that's when”" } } },
      { at: 5, point: ".popover .accept", ui: { popover: null } },
      { at: 5.05, note: "walk", caret: "noise drops, and ", run: "review.accept" },
      { at: 8, point: ".bytes-addition", ui: { popover: { by: "Jay", text: "A bridge to the last line?", change: "Add “The city does the editing. ”" } } },
      { at: 11.4, point: ".popover .reject", ui: { popover: null } },
      { at: 11.45, note: "walk", caret: "carry a notebook. ", run: "review.reject" },
    ],
  },

  /** Every note and every command, a few letters away. */
  keys: {
    size: [960, 600],
    length: 20.5,
    still: 3.4,
    notes: {
      today: { ...today, text: TODAY },
      yesterday: { ...yesterday, text: YESTERDAY },
      valencia: { ...valencia, text: TRIP },
    },
    ui: { tabs: ["today"], active: "today", single: true },
    steps: [
      { at: 1.2, ui: { palette: list("Search notes", notes, { section: "Recent" }), keys: "⌘O" } },
      { at: 2.2, ask: "val", rows: notes, preview: "valencia" },
      { at: 4.2, ui: { palette: null, keys: "↩" } },
      { at: 6.2, ui: { palette: list("Command", commands), keys: "⌘P" } },
      { at: 7.1, ask: "fold", rows: commands },
      { at: 8.6, note: "valencia", run: "note.foldAll", ui: { palette: null, keys: "↩" } },
      { at: 10.8, ui: { palette: list("Search notes", notes, { section: "Recent" }), keys: "⌘O" } },
      { at: 11.6, ask: "yes", rows: notes, preview: "yesterday" },
      { at: 13.4, ui: { palette: null, keys: "↩" } },
      { at: 14.4, note: "yesterday", caret: "Slow morning.", ui: {} },
      { at: 15, ui: { palette: list("Format", formats), keys: "⌘/" } },
      { at: 15.9, ask: "quo", rows: formats },
      { at: 17.4, note: "yesterday", run: "format.quote", ui: { palette: null, keys: "↩" } },
    ],
  },

  /** A day's note, the same day in other years, and a calendar of all of them. */
  days: {
    size: [900, 600],
    length: 22,
    still: 11,
    notes: {
      today: { ...today, text: `# ${day(0)}

Coffee on the balcony, sun already on the wall.
` },
      past: { folder: "Daily", title: "{day:-365}", text: `# ${day(-365)}

First swim of the year. Cold for a minute, then perfect.

![](/photos/beach.svg)
![](/photos/street.svg)
![](/photos/oranges.svg)

Oranges from the market, four for a euro.
` },
      yesterday: { ...yesterday, text: YESTERDAY },
    },
    ui: { tabs: ["today"], active: "today", single: true, status: { today: "↺ {year:-365}" } },
    steps: [
      { at: 1, note: "today", caret: "on the wall.", type: " Nobody up yet but the swifts, and me with one good idea about the ending.", ui: { status: {} } },
      { at: 2.4, ui: { quiet: true } },
      { at: 8.4, ui: { quiet: false, status: { today: "↺ {year:-365}" } } },
      { at: 9.4, point: ".pane.active .status", ui: { preview: "past" } },
      { at: 13.4, ui: { palette: { kind: "calendar", query: "", rows: [], selected: 0 }, preview: "today", keys: "⌘⇧C" } },
      { at: 15, ui: { select: -1, preview: "yesterday", keys: "←" } },
      { at: 16.4, ui: { select: 0, preview: "today", keys: "→" } },
      { at: 17.8, ui: { select: -1, preview: "yesterday", keys: "←" } },
      { at: 19, ui: { palette: null, keys: "↩" } },
    ],
  },

  /** Jay knows what is open, and files an inbox into it. */
  jay: {
    size: [1000, 620],
    length: 20,
    still: 12.5,
    notes: {
      inbox: { folder: "", title: "Inbox", text: `# Inbox

- Casa Montaña, for the anchovies
- The Shadow of the Wind, says Ana
- la madrugada: the hours before dawn
- 14:30 something?
` },
      trip: { ...valencia, text: "# Valencia\n\nFour days, one suitcase.\n\n- Tapas in Ruzafa\n- Turia gardens\n" },
      words: { folder: "Learning", title: "Spanish words", text: "# Spanish words\n\n- la mesa: the table\n- el puente: the bridge\n" },
    },
    ui: { tabs: ["inbox", "trip", "words"], active: "inbox", single: false },
    steps: [
      { at: 1.2, ui: { chat: { lines: [], field: "" }, keys: "⌘J" } },
      { at: 2.2, asks: "File my inbox into the notes I have open" },
      { at: 5.6, doing: "Reading the open notes" },
      { at: 7.4, doing: "Filing two lines" },
      { at: 7.5, ui: { look: "trip" } },
      { at: 8, note: "trip", agent: "\n- Casa Montaña, for the anchovies", after: "Turia gardens" },
      { at: 8.05, note: "inbox", text: (was) => was.replace("- Casa Montaña, for the anchovies\n", "") },
      { at: 8.7, ui: { look: "words" } },
      { at: 9, note: "words", agent: "\n- la madrugada: the hours before dawn", after: "the bridge" },
      { at: 9.05, note: "inbox", text: (was) => was.replace("- la madrugada: the hours before dawn\n", "") },
      { at: 10, doing: "" },
      { at: 10.2, answer: "The restaurant is in Valencia and the word in Spanish words. I left the book and “14:30 something?”, as neither fits an open note." },
      { at: 16, ui: { chat: null, keys: "esc" } },
    ],
  },

  /** Another agent on the same folder: its words are marked, whoever it is. */
  agents: {
    size: [860, 540],
    terminal: [460, 240],
    length: 18,
    still: 11.5,
    notes: { cafe: { folder: "Work", title: "Launch", text: `# Launch

We open on Friday at nine.

- [ ] Print the menu
- [ ] Fix the sign

## What people asked for

` } },
    ui: { tabs: ["cafe"], active: "cafe", single: true, terminal: [] },
    steps: [
      { at: 0.8, shell: "claude" },
      { at: 2.2, shell: "Sum up Feedback/ in Launch.md", prompt: "›" },
      { at: 5.4, out: "⏺ Read 14 files" },
      { at: 7, out: "⏺ Update(Work/Launch.md)" },
      { at: 7.4, note: "cafe", agent: "- Oat milk, nine times\n- A table outside\n- Earlier on Sundays", after: "What people asked for\n\n" },
      { at: 8.4, out: "  Added 3 lines" },
      { at: 11, note: "cafe", caret: "A table outside", type: ", in the shade" },
    ],
  },

  /** The app's commands on the same folder, with no window. */
  cli: {
    size: [600, 440],
    terminal: [530, 184],
    length: 13,
    still: 5.4,
    notes: { tapas: { folder: "Inbox", title: "Tapas", text: `# Tapas

Old barrels, a marble bar, and the best anchovies in the city.

- [ ] Book for four
` } },
    ui: { tabs: ["tapas"], active: "tapas", single: true, terminal: [] },
    steps: [
      { at: 1, shell: 'bytes notes.move --notes Inbox/Tapas.md --destination Trips' },
      { at: 4.6, ui: { moved: { tapas: { folder: "Trips", title: "Tapas" } } } },
      { at: 6.4, shell: 'echo "- [ ] Bring Ana" >> Trips/Tapas.md' },
      { at: 9.2, note: "tapas", text: (was) => `${was}- [ ] Bring Ana\n` },
    ],
  },

  /** An iPhone by its gestures: swipe a row, pull to search, swipe back. */
  phone: {
    length: 24,
    still: 14,
    notes: { today: { ...today, text: TODAY } },
    phone: "today",
    ui: { tabs: [], active: "today", home: true, count: "1 of 2" },
    steps: [
      { at: 1.4, tap: ".home .pin", moves: [-170, 0, 0.6], ui: { swiped: true } },
      { at: 3.6, tap: ".home .pin", moves: [170, 0, 0.5], ui: { swiped: false } },
      { at: 5, tap: ".home .search", moves: [0, 120, 0.8], ui: { pulled: true } },
      { at: 5.9, ui: { pulled: false, keyboard: true, palette: list("Search notes", notes.slice(1), { section: "Recent" }) } },
      { at: 6.9, ask: "tod", rows: notes },
      { at: 8.4, tap: ".palette li", ui: { palette: null, home: false, keyboard: false } },
      { at: 10, note: "today", on: "phone", tap: "Send Ana the draft", caret: "Send Ana the draft", ui: { keyboard: true } },
      { at: 11, note: "today", on: "phone", key: "Enter", tap: "#return" },
      { at: 11.6, note: "today", on: "phone", type: "Buy sunscreen", slow: 1.7 },
      { at: 15.2, tap: "#hide", ui: { keyboard: false } },
      { at: 16.6, note: "today", on: "phone", tick: "Send Ana the draft" },
      { at: 17.8, note: "today", on: "phone", tick: "Buy sunscreen" },
      { at: 19.4, tap: ".edge", moves: [300, 0, 0.7], ui: { home: true, count: "✓ 3" } },
    ],
  },

  /** Something found elsewhere, shared into the folder. */
  share: {
    length: 13,
    still: 5.6,
    notes: { found: { folder: "Inbox", title: "Where to eat paella", text: `# Where to eat paella

https://comer.example/paella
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
