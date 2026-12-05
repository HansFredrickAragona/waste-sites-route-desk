import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const app = readFileSync(new URL("./app.js", import.meta.url), "utf8");
const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
assert.match(html, /id="meeting-board"[^>]*class="meeting-board"/);

function makeNode(tag = "div") {
  const classes = new Set();
  const node = {
    tagName: tag,
    children: [],
    className: "",
    textContent: "",
    value: "",
    hidden: false,
    classList: {
      add(...names) { names.forEach((name) => classes.add(name)); },
      remove(...names) { names.forEach((name) => classes.delete(name)); },
      contains(name) { return classes.has(name); },
      toggle(name, force) {
        const next = force === undefined ? !classes.has(name) : Boolean(force);
        if (next) classes.add(name); else classes.delete(name);
        return next;
      }
    },
    setAttribute() {},
    addEventListener() {},
    append(...kids) { node.children.push(...kids); },
    replaceChildren(...kids) { node.children = kids; },
    get childElementCount() { return node.children.length; },
    get firstElementChild() { return node.children[0]; },
    get lastElementChild() { return node.children[node.children.length - 1]; },
    focus() {}
  };
  return node;
}

function makeDocument(selectors) {
  return {
    querySelector: (selector) => selectors[selector] ?? makeNode(),
    createElement: (tag) => makeNode(tag),
    createTextNode: (text) => ({ textContent: text, children: [] }),
    documentElement: Object.assign(makeNode(), { addEventListener() {} }),
    body: Object.assign(makeNode(), { addEventListener() {} }),
    addEventListener() {}
  };
}

function text(node) {
  if (!node) return "";
  if (typeof node === "string") return node;
  return [node.textContent ?? "", ...(node.children ?? []).map(text)].join(" ").replace(/\s+/g, " ").trim();
}

function render({ meetings, filter = "" }) {
  const board = makeNode();
  const selectors = {
    "#filter": { value: filter },
    "#search": { value: "" },
    "#meeting-day": { value: "" },
    "#meeting-date": { value: "" },
    "#message": makeNode(),
    "#meeting-board": board
  };
  const context = runInNewContext(
    app + "\nstate = __state; renderMeetingBoard();\n({ board: document.querySelector('#meeting-board'), message: document.querySelector('#message') });",
    {
      __state: { barangays: [], meetings },
      document: makeDocument(selectors),
      setInterval() {},
      matchMedia: () => ({ matches: false, addEventListener() {} }),
      fetch: () => new Promise(() => {})
    }
  );
  return { lanes: board.children, message: context.message.textContent };
}

const meetings = [
  { Barangay: "Atok Trail", "Meeting date": "2026-12-07", Time: "9:00 AM", Status: "Scheduled", Remark: "" },
  { Barangay: "Balsigan", "Meeting date": "2026-12-08", Time: "2:00 PM", Status: "Scheduled", Remark: "Bring map" },
  { Barangay: "Camp 7", "Meeting date": "2026-11-12", Time: "11:00 AM", Status: "Complete", Remark: "" },
  { Barangay: "Irisan", "Meeting date": "", Time: "", Status: "Not set", Remark: "No show" }
];

const board = render({ meetings });
assert.equal(board.lanes.length, 3, "One lane per status.");
assert.deepEqual(board.lanes.map((lane) => text(lane.children[0])), ["Scheduled 2", "Complete 1", "Not set 1"]);
assert.match(text(board.lanes[0]), /Atok Trail/);
assert.match(text(board.lanes[0]), /2026-12-08/);
assert.match(text(board.lanes[0]), /Bring map/);
assert.match(text(board.lanes[1]), /Camp 7/);
assert.match(text(board.lanes[2]), /Irisan/);

// The lane carries the status; cards no longer repeat a status label.
["Scheduled", "Complete", "Not set"].forEach((status, lane) => {
  const card = board.lanes[lane].children[1].children[0];
  assert.doesNotMatch(text(card), new RegExp(status));
  assert.equal(card.className, "meeting-card " + (status === "Not set" ? "not-set" : status.toLowerCase()));
});

const filtered = render({ meetings, filter: "Complete" });
assert.deepEqual(filtered.lanes.map((lane) => text(lane.children[0])), ["Scheduled 0", "Complete 1", "Not set 0"]);
assert.match(text(filtered.lanes[0]), /Hidden by filter/);
assert.doesNotMatch(text(filtered.lanes[0]), /Atok Trail/);
assert.match(text(filtered.lanes[1]), /Camp 7/);

const empty = render({ meetings: [] });
assert.deepEqual(empty.lanes.map((lane) => text(lane.children[0])), ["Scheduled 0", "Complete 0", "Not set 0"]);
assert.equal(empty.message, "No matching records.");
assert.match(text(empty.lanes[0]), /No meetings/);

// Drag-and-drop transitions, validation, and card interaction guards.
function renderInteractive({ meetings, compact = false, selection = "" }) {
  const board = makeNode();
  const message = makeNode();
  const apiCalls = [];
  const openedEditors = [];
  const openedBarangays = [];
  const selectors = {
    "#filter": { value: "" },
    "#search": { value: "" },
    "#meeting-day": { value: "" },
    "#meeting-date": { value: "" },
    "#message": message,
    "#meeting-board": board,
    "#email-select-all": makeNode(),
    "#email-selection-status": makeNode(),
    "#email-confirm": makeNode()
  };
  const context = runInNewContext(
    app + `
    state = __state;
    selectionMode = __selection;
    save = async (path, body) => {
      __apiCalls.push({ path, body });
      const next = structuredClone(state);
      next.meetings[body.index] = body.meeting;
      state = next;
    };
    editMeeting = (row, index, focusField) => {
      __openedEditors.push({ row, index, focusField });
    };
    openBarangay = (name) => {
      __openedBarangays.push(name);
    };
    renderMeetingBoard();
    ({ board: document.querySelector('#meeting-board'), dropMeetingIntoStatus, clearDragState });
    `,
    {
      __state: { barangays: [], meetings },
      __selection: selection,
      __apiCalls: apiCalls,
      __openedEditors: openedEditors,
      __openedBarangays: openedBarangays,
      document: makeDocument(selectors),
      setInterval() {},
      setTimeout(fn) { fn(); },
      requestAnimationFrame(fn) { fn(); },
      matchMedia: () => ({ matches: compact, addEventListener() {} }),
      fetch: () => new Promise(() => {})
    }
  );
  return { lanes: board.children, message, apiCalls, openedEditors, openedBarangays, context };
}

const dndMeetings = [
  { Barangay: "Atok Trail", "Meeting date": "2026-12-07", Time: "9:00 AM", Status: "Scheduled", Remark: "" },
  { Barangay: "Camp 7", "Meeting date": "2026-11-12", Time: "11:00 AM", Status: "Complete", Remark: "" },
  { Barangay: "Irisan", "Meeting date": "", Time: "", Status: "Not set", Remark: "No show" },
  { Barangay: "Bakakeng", "Meeting date": "2026-12-10", Time: "1:00 PM", Status: "Not set", Remark: "Dated" }
];

// Desktop cards are draggable; selection & mobile modes disable dragging.
const desktopBoard = renderInteractive({ meetings: dndMeetings });
assert.equal(desktopBoard.lanes[0].children[1].children[0].draggable, true);
assert.equal(renderInteractive({ meetings: dndMeetings, compact: true }).lanes[0].children[1].children[0].draggable, undefined);
assert.equal(renderInteractive({ meetings: dndMeetings, selection: "email" }).lanes[0].children[1].children[0].draggable, undefined);

// Simulate all 4 dated drag-and-drop transitions plus Not set -> Scheduled/Complete (with & without date).
const datedTransitions = [
  [0, 1, "Complete"],   // Scheduled -> Complete
  [0, 2, "Not set"],    // Scheduled -> Not set
  [1, 0, "Scheduled"],  // Complete -> Scheduled
  [1, 2, "Not set"]     // Complete -> Not set
];
for (const [fromLane, toLane, expectedStatus] of datedTransitions) {
  const sim = renderInteractive({ meetings: dndMeetings });
  const card = sim.lanes[fromLane].children[1].children[0];
  const targetLane = sim.lanes[toLane];
  card.ondragstart({ dataTransfer: { setData() {} } });
  targetLane.ondragenter({ preventDefault() {} });
  targetLane.ondragover({ preventDefault() {}, dataTransfer: {} });
  targetLane.ondrop({ preventDefault() {} });
  assert.equal(sim.apiCalls.length, 1);
  assert.equal(sim.apiCalls[0].path, "/api/meeting");
  assert.equal(sim.apiCalls[0].body.meeting.Status, expectedStatus);
}

// Not set without date dragged to Scheduled or Complete opens editMeeting instead of saving.
for (const [toLane, targetStatus] of [[0, "Scheduled"], [1, "Complete"]]) {
  const sim = renderInteractive({ meetings: [dndMeetings[2]] });
  const card = sim.lanes[2].children[1].children[0];
  card.ondragstart({ dataTransfer: { setData() {} } });
  sim.lanes[toLane].ondrop({ preventDefault() {} });
  assert.equal(sim.apiCalls.length, 0);
  assert.equal(sim.openedEditors.length, 1);
  assert.equal(sim.openedEditors[0].row.Status, targetStatus);
  assert.equal(sim.openedEditors[0].focusField, "Meeting date");
}

// Not set WITH date dragged to Scheduled or Complete saves directly.
for (const [toLane, targetStatus] of [[0, "Scheduled"], [1, "Complete"]]) {
  const sim = renderInteractive({ meetings: [dndMeetings[3]] });
  const card = sim.lanes[2].children[1].children[0];
  card.ondragstart({ dataTransfer: { setData() {} } });
  sim.lanes[toLane].ondrop({ preventDefault() {} });
  assert.equal(sim.apiCalls.length, 1);
  assert.equal(sim.apiCalls[0].body.meeting.Status, targetStatus);
}

// Dropping on the same lane is a no-op; normal click opens barangay.
const sameLane = renderInteractive({ meetings: [dndMeetings[0]] });
const firstCard = sameLane.lanes[0].children[1].children[0];
let prevented = false;
firstCard.ondragstart({ dataTransfer: { setData() {} } });
sameLane.lanes[0].ondrop({ preventDefault() { prevented = true; } });
assert.equal(prevented, false);
assert.equal(sameLane.apiCalls.length, 0);
firstCard.ondragend();
firstCard.onclick({ target: { closest: () => null } });
assert.deepEqual(sameLane.openedBarangays, ["Atok Trail"]);

// Dashboard retains KPIs, 4 status pies, and Meetings per day history + popover breakdown.
function makeRichNode(tag = "div") {
  const node = makeNode(tag);
  node.style = { setProperty() {} };
  node.dataset = {};
  node.matches = () => false;
  node.hidePopover = () => {};
  node.showPopover = () => { node.popoverShown = true; };
  node.getBoundingClientRect = () => ({ left: 20, top: 100, bottom: 130 });
  node.offsetWidth = 280;
  node.offsetHeight = 160;
  node.addEventListener = (event, fn) => {
    node["on_" + event] = fn;
  };
  return node;
}
const dashSelectors = new Map();
const dashDoc = {
  hidden: false,
  querySelector: (selector) => {
    if (!dashSelectors.has(selector)) dashSelectors.set(selector, makeRichNode());
    return dashSelectors.get(selector);
  },
  querySelectorAll: () => [],
  createElement: (tag) => makeRichNode(tag),
  createTextNode: (textValue) => ({ textContent: textValue, children: [] }),
  documentElement: makeRichNode(),
  body: makeRichNode(),
  addEventListener() {}
};
const dashState = {
  barangays: [
    { "Barangay Name": "Atok Trail", "Email sent": "Yes", isTextSent: "Yes", isreplied: "Yes" },
    { "Barangay Name": "Camp 7", "Email sent": "No", isTextSent: "No", isreplied: "No" },
    { "Barangay Name": "Irisan", "Email sent": "Yes", isTextSent: "No", isreplied: "No" }
  ],
  meetings: [
    { Barangay: "Atok Trail", "Meeting date": "2026-12-08", Time: "2:00 PM", Status: "Scheduled", Remark: "Afternoon" },
    { Barangay: "Camp 7", "Meeting date": "2026-12-08", Time: "9:00 AM", Status: "Complete", Remark: "Morning" },
    { Barangay: "Camp 7", "Meeting date": "2026-11-12", Time: "10:00 AM", Status: "Complete", Remark: "" },
    { Barangay: "Camp 7", "Meeting date": "", Time: "", Status: "Not set", Remark: "Undated" }
  ]
};
runInNewContext(
  app + `
  state = __state;
  renderDashboard();
  const secondToggle = document.querySelector("#daily-meetings").children[1].children[0];
  secondToggle.on_click({ preventDefault() {} });
  `,
  {
    __state: dashState,
    document: dashDoc,
    innerWidth: 1280,
    innerHeight: 800,
    setInterval() {},
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    fetch: () => new Promise(() => {})
  }
);
assert.deepEqual(
  dashSelectors.get("#summary").children.map((card) => text(card)),
  ["2 Has movement", "1 No movement", "1 Completed barangays", "1 Scheduled", "0 Not set"]
);
assert.equal(dashSelectors.get("#email-pie").children.length, 2, "Email pie has outer + inner ring.");
assert.equal(dashSelectors.get("#text-pie").children.length, 2, "Text pie has outer + inner ring.");
assert.equal(
  text(dashSelectors.get("#email-legend")),
  "Outer · Emailed: 2 Outer · Not emailed: 1 Inner · Replied: 1 Inner · Not replied: 2"
);
assert.equal(
  text(dashSelectors.get("#text-legend")),
  "Outer · Texted: 1 Outer · Not texted: 2 Inner · Replied: 1 Inner · Not replied: 2"
);
assert.equal(
  text(dashSelectors.get("#movement-legend")),
  "Completed: 1 Scheduled: 1 Not set: 0 No movement: 1"
);
const dailyItems = dashSelectors.get("#daily-meetings").children;
assert.equal(dailyItems.length, 2, "Only dated Scheduled/Complete dates appear, sorted ascending.");
assert.equal(text(dailyItems[0]), "2026-11-12 1");
assert.equal(text(dailyItems[1]), "2026-12-08 2");
const dayCard = dashSelectors.get("#day-card");
assert.equal(dayCard.popoverShown, true);
assert.match(text(dayCard), /^2026-12-08 Camp 7 9:00 AM · Complete Morning Atok Trail 2:00 PM · Scheduled Afternoon$/);

console.log("meeting board: lanes, cards, status filter, drag-and-drop, and dashboard history OK");
