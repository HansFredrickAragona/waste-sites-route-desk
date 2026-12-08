import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const app = readFileSync(new URL("./app.js", import.meta.url), "utf8");
const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");

assert.match(html, /id="roster-filter-bar"/);
assert.match(html, /id="roster-count"/);
assert.match(html, /id="clear-all-filters"/);
assert.match(html, /id="mobile-filters"/);

class MockNode {}

function makeNode(tag = "div") {
  const classes = new Set();
  const attrs = new Map();
  const node = {
    tagName: tag.toUpperCase(),
    children: [],
    className: "",
    textContent: "",
    value: "",
    type: "",
    checked: false,
    disabled: false,
    hidden: false,
    open: false,
    dataset: {},
    style: {},
    attrs,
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
    setAttribute(name, value) {
      attrs.set(name, String(value));
      if (name === "class") node.className = String(value);
    },
    getAttribute(name) { return attrs.get(name) ?? null; },
    addEventListener() {},
    append(...kids) {
      for (const kid of kids) {
        if (typeof kid === "object" && kid) kid.parentNode = node;
      }
      node.children.push(...kids);
    },
    replaceChildren(...kids) {
      for (const kid of kids) {
        if (typeof kid === "object" && kid) kid.parentNode = node;
      }
      node.children = kids;
    },
    get childElementCount() { return node.children.length; },
    get firstElementChild() { return node.children[0]; },
    get lastElementChild() { return node.children[node.children.length - 1]; },
    get rows() { return node.children; },
    get cells() { return node.children; },
    get lastChild() { return node.children[node.children.length - 1]; },
    getBoundingClientRect: () => ({ left: 120, top: 40, bottom: 72, right: 200 }),
    contains(target) {
      if (target === node) return true;
      return node.children.some((child) => typeof child === "object" && child?.contains?.(target));
    },
    closest(selector) {
      const parts = selector.split(",").map((s) => s.trim());
      let cur = node;
      while (cur) {
        for (const part of parts) {
          if (part.startsWith("#") && cur.id === part.slice(1)) return cur;
          if (part.startsWith("[") && part.endsWith("]")) {
            const attrName = part.slice(1, -1);
            if (cur.attrs?.has(attrName)) return cur;
          }
        }
        cur = cur.parentNode ?? null;
      }
      return null;
    },
    click() {
      if (node.tagName === "INPUT" && node.type === "checkbox") {
        node.checked = !node.checked;
        node.onchange?.();
        return;
      }
      node.onclick?.({ stopPropagation() {}, target: node });
    },
    focus() { node.focused = true; },
    hidePopover() {},
    showPopover() {}
  };
  Object.setPrototypeOf(node, MockNode.prototype);
  return node;
}

function findAll(root, predicate, out = []) {
  if (!root || typeof root !== "object") return out;
  if (predicate(root)) out.push(root);
  for (const child of root.children ?? []) findAll(child, predicate, out);
  return out;
}

function text(node) {
  if (!node) return "";
  if (typeof node === "string") return node;
  return [node.textContent ?? "", ...(node.children ?? []).map(text)].join(" ").replace(/\s+/g, " ").trim();
}

function createHarness({ barangays, meetings }) {
  const thead = makeNode("thead");
  const tbody = makeNode("tbody");
  const body = makeNode("body");
  const docListeners = new Map();
  const selectors = {
    "#filter": makeNode("select"),
    "#search": makeNode("input"),
    "#meeting-day": makeNode("select"),
    "#meeting-date": makeNode("input"),
    "#message": makeNode("p"),
    "#meeting-board": makeNode("div"),
    "#email-selection": makeNode("button"),
    "#email-select-all": makeNode("button"),
    "#email-selection-status": makeNode("span"),
    "#email-confirm": makeNode("button"),
    "#add": makeNode("button"),
    "#roster-filter-bar": makeNode("div"),
    "#roster-count": makeNode("span"),
    "#clear-all-filters": makeNode("button"),
    "#mobile-filters": Object.assign(makeNode("button"), { id: "mobile-filters" }),
    ".table-wrap": makeNode("div"),
    "table": makeNode("table"),
    "thead": thead,
    "tbody": tbody
  };

  const doc = {
    querySelector: (selector) => {
      if (selector.startsWith("[data-col-filter=")) {
        const colId = selector.match(/"([^"]+)"/)?.[1];
        return findAll(thead, (el) => el.attrs?.get("data-col-filter") === colId)[0] ?? null;
      }
      return selectors[selector] ?? makeNode();
    },
    querySelectorAll: (selector) => {
      if (selector === ".meeting-email-choice input") {
        return findAll(tbody, (el) => el.tagName === "INPUT" && el.type === "checkbox");
      }
      if (selector === ".meeting-email-choice input:not(:checked)") {
        return findAll(tbody, (el) => el.tagName === "INPUT" && el.type === "checkbox" && !el.checked);
      }
      if (selector === "[data-col-filter]") {
        return findAll(thead, (el) => el.attrs?.has("data-col-filter"));
      }
      if (selector === "[data-col-filter], #mobile-filters") {
        return [...findAll(thead, (el) => el.attrs?.has("data-col-filter")), selectors["#mobile-filters"]];
      }
      return [];
    },
    createElement: (tag) => makeNode(tag),
    createTextNode: (value) => ({ textContent: value, children: [] }),
    documentElement: Object.assign(makeNode(), { addEventListener() {} }),
    body,
    addEventListener: (event, fn) => {
      if (!docListeners.has(event)) docListeners.set(event, []);
      docListeners.get(event).push(fn);
    }
  };

  const ctx = runInNewContext(
    app + `
    state = __state;
    view = "barangays";
    render();
    ({
      getState: () => state,
      setState: (next) => { state = next; },
      setSelectionMode: (mode) => { selectionMode = mode; },
      getSelection: () => meetingSelection,
      getColumnFilters: () => columnFilters,
      render,
      selectedRowsCsv,
      applyFilters,
      filterPopover
    });
    `,
    {
      __state: { barangays, meetings },
      document: doc,
      Node: MockNode,
      innerWidth: 1280,
      innerHeight: 800,
      setInterval() {},
      setTimeout(fn) { fn(); },
      matchMedia: () => ({ matches: false, addEventListener() {} }),
      fetch: () => new Promise(() => {})
    }
  );

  return {
    ...ctx,
    selectors,
    thead,
    tbody,
    docListeners,
    funnel(colId) {
      return findAll(thead, (el) => el.attrs?.get("data-col-filter") === colId)[0];
    },
    popoverCheckboxes() {
      return findAll(ctx.filterPopover, (el) => el.tagName === "INPUT" && el.type === "checkbox");
    },
    popoverOptions() {
      return findAll(ctx.filterPopover, (el) => el.className === "col-filter-option");
    },
    popoverButton(label) {
      return findAll(ctx.filterPopover, (el) => el.tagName === "BUTTON" && el.textContent === label)[0];
    },
    popoverSearch() {
      return findAll(ctx.filterPopover, (el) => el.tagName === "INPUT" && el.type === "search")[0];
    },
    rowNames() {
      return tbody.rows.map((tr) => tr.cells[1].dataset.label === "Barangay" ? text(tr.cells[1]) : "");
    }
  };
}

const sampleBarangays = [
  {
    "No.": "1", "Barangay Name": "Atok Trail", "Barangay Email Address": "atok@example.com",
    "Official Barangay Landline or Barangay CP Number": "074-111", "Name of Punong Barangay": "PB One",
    "Official Contact Number of Punong Barangay": "09171111111", isMeeting: "Yes", "Email sent": "Yes",
    isTextSent: "Yes", isreplied: "Yes"
  },
  {
    "No.": "2", "Barangay Name": "Balsigan", "Barangay Email Address": "",
    "Official Barangay Landline or Barangay CP Number": "", "Name of Punong Barangay": "PB Two",
    "Official Contact Number of Punong Barangay": "", isMeeting: "No", "Email sent": "",
    isTextSent: "No", isreplied: ""
  },
  {
    "No.": "3", "Barangay Name": "Camp 7", "Barangay Email Address": "camp7@example.com",
    "Official Barangay Landline or Barangay CP Number": "074-333", "Name of Punong Barangay": "PB Three",
    "Official Contact Number of Punong Barangay": "09173333333", isMeeting: "Yes", "Email sent": "Yes",
    isTextSent: "No", isreplied: "No"
  },
  {
    "No.": "4", "Barangay Name": "Irisan", "Barangay Email Address": "irisan@example.com",
    "Official Barangay Landline or Barangay CP Number": "", "Name of Punong Barangay": "PB Four",
    "Official Contact Number of Punong Barangay": "09174444444", isMeeting: "No", "Email sent": "No",
    isTextSent: "Yes", isreplied: "No"
  }
];
const sampleMeetings = [
  { Barangay: "Atok Trail", "Meeting date": "2026-12-01", Time: "9:00 AM", Status: "Complete", Remark: "" },
  { Barangay: "Camp 7", "Meeting date": "2026-12-09", Time: "10:00 AM", Status: "Scheduled", Remark: "" }
];

const h = createHarness({ barangays: sampleBarangays, meetings: sampleMeetings });

// 1. Initial full render, hidden toolbar #filter on Barangays, clean header data-col-title, and distinct value counts
assert.equal(h.tbody.rows.length, 4);
assert.equal(h.selectors["#filter"].hidden, true);
assert.equal(h.selectors["#roster-count"].textContent, "Showing 4 of 4 barangays");
assert.equal(h.selectors["#clear-all-filters"].disabled, true);
assert.equal(h.tbody.rows[0].cells[8].dataset.label, "Emailed");

h.funnel("emailed").click();
assert.equal(h.filterPopover.hidden, false);
assert.deepEqual(
  h.popoverOptions().map((opt) => text(opt)),
  ["Yes (2)", "No (2)"],
  "Emailed normalizes blank Email sent to No, matching badge display."
);

// 2. Filtering Email address by OR (camp7@example.com OR (Blank)) keeps full roster checklist intact
h.funnel("email").click();
const emailOpts = h.popoverOptions();
assert.deepEqual(
  emailOpts.map((opt) => text(opt)),
  ["atok@example.com (1)", "camp7@example.com (1)", "irisan@example.com (1)", "(Blank) (1)"]
);
// Uncheck atok and irisan -> leaves camp7 and (Blank) checked (OR within column)
for (const opt of emailOpts) {
  const labelText = text(opt);
  if (labelText.startsWith("atok") || labelText.startsWith("irisan")) {
    const cb = opt.children[0];
    cb.checked = false;
    cb.onchange();
  }
}
assert.equal(h.tbody.rows.length, 2);
assert.equal(h.selectors["#roster-count"].textContent, "Showing 2 of 4 barangays");
assert.equal(text(h.funnel("email")), "2");
assert.equal(h.funnel("email").classList.contains("is-active"), true);
// Checklist still shows all 4 full-roster values (never shifts under cursor)
assert.equal(h.popoverOptions().length, 4);

// 3. AND across columns: add Has movement = Yes -> only Camp 7 matches both
h.funnel("hasMovement").click();
const moveOpts = h.popoverOptions();
const moveNo = moveOpts.find((opt) => text(opt).startsWith("No")).children[0];
moveNo.checked = false;
moveNo.onchange();
assert.equal(h.tbody.rows.length, 1);
assert.equal(h.selectors["#roster-count"].textContent, "Showing 1 of 4 barangays");
assert.match(text(h.tbody.rows[0].cells[1]), /Camp 7/);
assert.equal(text(h.funnel("email")), "2", "Other column filter badge stays untouched.");
assert.equal(text(h.funnel("hasMovement")), "1");

// 4. Blank handling in Barangay phone: blank is (Blank), never wildcard
h.funnel("barangayPhone").click();
const phoneOpts = h.popoverOptions();
assert.deepEqual(phoneOpts.map((opt) => text(opt)), ["074-111 (1)", "074-333 (1)", "(Blank) (2)"]);
h.popoverButton("Uncheck all").click();
const blankCb = phoneOpts.find((opt) => text(opt).startsWith("(Blank)")).children[0];
blankCb.checked = true;
blankCb.onchange();
// With email=(camp7 or Blank) AND hasMovement=Yes AND barangayPhone=(Blank) -> 0 rows
assert.equal(h.tbody.rows.length, 0);
assert.equal(h.selectors["#message"].textContent, "No matching records.");

// Clear button closes popover, clears only barangayPhone filter, and returns focus to funnel button
h.popoverButton("Clear").click();
assert.equal(h.filterPopover.hidden, true);
assert.equal(h.funnel("barangayPhone").focused, true);
assert.equal(h.tbody.rows.length, 1);

// 5. Escape & outside click close popover and return focus
h.funnel("hasMovement").click();
assert.equal(h.filterPopover.hidden, false);
for (const fn of h.docListeners.get("keydown") ?? []) fn({ key: "Escape", preventDefault() {} });
assert.equal(h.filterPopover.hidden, true);
assert.equal(h.funnel("hasMovement").focused, true);

h.funnel("hasMovement").click();
for (const fn of h.docListeners.get("pointerdown") ?? []) fn({ target: makeNode("div") });
assert.equal(h.filterPopover.hidden, true);

// 6. Search combines with multiple column filters (AND), and Clear all filters resets everything
h.selectors["#clear-all-filters"].click();
assert.equal(h.tbody.rows.length, 4);
assert.equal(h.selectors["#roster-count"].textContent, "Showing 4 of 4 barangays");
assert.equal(h.selectors["#clear-all-filters"].disabled, true);

h.funnel("texted").click();
h.popoverOptions().find((opt) => text(opt).startsWith("Yes")).children[0].checked = false;
h.popoverOptions().find((opt) => text(opt).startsWith("Yes")).children[0].onchange();
assert.equal(h.tbody.rows.length, 2); // Balsigan, Camp 7 (Texted = No)
h.selectors["#search"].value = "camp";
h.applyFilters();
assert.equal(h.tbody.rows.length, 1);
assert.match(text(h.tbody.rows[0].cells[1]), /Camp 7/);

h.funnel("hasMovement").click();
h.popoverOptions().find((opt) => text(opt).startsWith("Yes")).children[0].checked = false;
h.popoverOptions().find((opt) => text(opt).startsWith("Yes")).children[0].onchange();
assert.equal(h.tbody.rows.length, 0);

// 7. Clear all filters resets search and all column filters
h.selectors["#clear-all-filters"].click();
assert.equal(h.selectors["#search"].value, "");
assert.equal(h.tbody.rows.length, 4);

// 8. Re-render after badge toggle / contact edit preserves active column filters
h.funnel("texted").click();
h.popoverOptions().find((opt) => text(opt).startsWith("No")).children[0].checked = false;
h.popoverOptions().find((opt) => text(opt).startsWith("No")).children[0].onchange();
assert.equal(h.tbody.rows.length, 2); // Atok Trail, Irisan
h.render("1:Email sent");
assert.equal(h.tbody.rows.length, 2);
assert.equal(text(h.funnel("texted")), "1");

// 9. Selection mode & exports operate only on visible (filtered) rows, and filter changes clear selection
h.setSelectionMode("csv");
h.render();
h.selectors["#email-select-all"].click();
assert.equal(h.getSelection().size, 2);
const exportedCsv = h.selectedRowsCsv("barangays", [...h.getSelection().keys()]);
assert.match(exportedCsv, /Atok Trail/);
assert.match(exportedCsv, /Irisan/);
assert.doesNotMatch(exportedCsv, /Balsigan|Camp 7/);
// Changing column filter clears meetingSelection
h.funnel("hasMeeting").click();
h.popoverOptions().find((opt) => text(opt).startsWith("No")).children[0].checked = false;
h.popoverOptions().find((opt) => text(opt).startsWith("No")).children[0].onchange();
assert.equal(h.getSelection().size, 0, "Changing a column filter clears meetingSelection.");
assert.equal(h.tbody.rows.length, 1); // Only Atok Trail

// 10. Pruning stale filter values after CSV reload while keeping valid ones
h.selectors["#clear-all-filters"].click();
h.setSelectionMode("");
h.funnel("barangay").click();
h.popoverButton("Uncheck all").click();
for (const opt of h.popoverOptions()) {
  const labelText = text(opt);
  if (labelText.startsWith("Atok Trail") || labelText.startsWith("Irisan")) {
    const cb = opt.children[0];
    cb.checked = true;
    cb.onchange();
  }
}
assert.equal(h.tbody.rows.length, 2);
// Reload state without Irisan -> Irisan pruned, Atok Trail kept
h.setState({
  barangays: sampleBarangays.filter((row) => row["Barangay Name"] !== "Irisan"),
  meetings: sampleMeetings
});
h.render();
assert.equal(h.tbody.rows.length, 1);
assert.deepEqual([...h.getColumnFilters().get("barangay")], ["Atok Trail"]);

// 11. Mobile Filters button opens stacked column groups with active count
assert.equal(h.selectors["#mobile-filters"].textContent, "Filters (1)");
h.selectors["#mobile-filters"].click();
assert.equal(h.filterPopover.hidden, false);
assert.match(h.filterPopover.className, /is-mobile-all/);
assert.equal(findAll(h.filterPopover, (el) => el.tagName === "DETAILS").length, 11);

// 12. Popover value search filters checklist locally for >8 values
const bigBarangays = Array.from({ length: 12 }, (_, idx) => ({
  "No.": String(idx + 1),
  "Barangay Name": idx === 5 ? "Camp 7" : `Barangay ${idx + 1}`,
  "Barangay Email Address": `b${idx + 1}@example.com`,
  "Official Barangay Landline or Barangay CP Number": "",
  "Name of Punong Barangay": `PB ${idx + 1}`,
  "Official Contact Number of Punong Barangay": "",
  isMeeting: "No", "Email sent": "Yes", isTextSent: "No", isreplied: "No"
}));
const hBig = createHarness({ barangays: bigBarangays, meetings: [] });
hBig.funnel("barangay").click();
const searchInput = hBig.popoverSearch();
assert.ok(searchInput, "Search box renders for large lists (>8 values).");
searchInput.value = "Camp";
searchInput.oninput();
const visibleOpts = hBig.popoverOptions().filter((opt) => !opt.hidden);
assert.equal(visibleOpts.length, 1);
assert.match(text(visibleOpts[0]), /Camp 7 \(1\)/);

console.log("column filters: OR/AND, blanks, search, clear-all, pruning, selection, mobile OK");
