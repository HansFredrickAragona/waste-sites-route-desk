const $ = (selector) => document.querySelector(selector);
const cursorGlow = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");

document.documentElement.addEventListener("pointermove", (event) => {
  if (!cursorGlow.matches || event.pointerType !== "mouse") return;
  document.body.style.setProperty("--cursor-x", event.clientX + "px");
  document.body.style.setProperty("--cursor-y", event.clientY + "px");
});
document.documentElement.addEventListener("pointerleave", () => {
  document.body.style.removeProperty("--cursor-x");
  document.body.style.removeProperty("--cursor-y");
});
const form = $("#form");
const editor = $("#editor");
const weekday = new Intl.DateTimeFormat("en", { weekday: "long", timeZone: "UTC" });
const manilaDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Manila", dateStyle: "short" });
const meetingFilters = ["All meetings", "Scheduled", "Complete", "Not set"];
const tabs = ["dashboard", "meetings", "barangays"];
const sidebarTabs = matchMedia("(min-width: 801px)");
function updateTabOrientation() {
  $(".tabs").setAttribute("aria-orientation", sidebarTabs.matches ? "vertical" : "horizontal");
}
sidebarTabs.addEventListener("change", updateTabOrientation);
updateTabOrientation();
let state = { barangays: [], meetings: [] };
let view = "meetings";
let selectionMode = "";
const meetingSelection = new Map();
const meetingMenu = document.createElement("div");
const compactMeetings = matchMedia("(max-width: 800px)");
compactMeetings.addEventListener("change", () => {
  if (view === "meetings") render();
});
meetingMenu.id = "meeting-menu";
meetingMenu.setAttribute("popover", "auto");
meetingMenu.setAttribute("aria-label", "Meeting actions");
document.body.append(meetingMenu);

function element(tag, value) {
  const node = document.createElement(tag);
  node.textContent = value;
  return node;
}

function fillSelect(select, choices) {
  select.replaceChildren(...choices.map(([value, label]) => new Option(label, value)));
}

function field(name, label, value, choices, type = "text") {
  const wrapper = element("label", label);
  const input = document.createElement(choices ? "select" : "input");
  input.name = name;
  if (choices) fillSelect(input, choices);
  else input.type = type;
  if (type === "file") input.accept = ".csv,text/csv";
  else input.value = value;
  wrapper.append(input);
  $("#fields").append(wrapper);
  return input;
}

function openEditor(title, submit, submitLabel = "Save changes") {
  closeColumnFilter(false);
  $("#editor-title").textContent = title;
  $("#fields").replaceChildren();
  $("#error").textContent = "";
  const button = form.querySelector('[type="submit"]');
  button.textContent = submitLabel;
  form.onsubmit = async (event) => {
    event.preventDefault();
    button.disabled = true;
    $("#cancel").disabled = true;
    try {
      await submit(Object.fromEntries(new FormData(form)));
      editor.close();
      render();
    } catch (error) {
      $("#error").textContent = error.message;
    } finally {
      button.disabled = false;
      $("#cancel").disabled = false;
    }
  };
  editor.showModal();
}

async function post(path, body) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  return saveResponse(response);
}

async function save(path, body) {
  state = await post(path, body);
  meetingSelection.clear();
}

async function saveResponse(response) {
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("Restart the tracker server and refresh this page, then try again.");
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Could not save.");
  return data;
}

function editMeeting(row = {}, index, focusFieldName = "") {
  openEditor(index === undefined ? "Add meeting" : "Edit meeting",
    (meeting) => save("/api/meeting", { index, meeting }));
  const names = state.barangays.map((item) => item["Barangay Name"])
    .filter((name) => name && !/^\d+$/.test(name));
  field("Barangay", "Barangay", row.Barangay || "",
    [["", "Select a barangay"], ...names.map((name) => [name, name])]);
  const dateInput = field("Meeting date", "Meeting date", row["Meeting date"] || "", null, "date");
  field("Time", "Time (optional, e.g. 3:00 PM)", row.Time || "");
  field("Status", "Status", row.Status || "Scheduled",
    meetingFilters.slice(1).map((status) => [status, status]));
  field("Remark", "Remark (optional)", row.Remark ?? "");
  if (focusFieldName === "Meeting date") dateInput.focus();
}

function meetingDetails(row) {
  return [row.Barangay, row["Meeting date"] || "Date pending", row.Time || "Time pending", row.Status].join(" · ");
}

function deleteMeeting(row, index) {
  openEditor("Delete meeting?", () => save("/api/meeting/delete", { index, expected: row }), "Confirm delete");
  $("#fields").append(element("p", meetingDetails(row)));
}

function meetingMergeTargets(row, index, meetings) {
  return meetings.filter((target) => target.index !== index
    && target.row.Barangay === row.Barangay
    && (target.row.Status === row.Status || (row.Status === "Not set" && target.row.Status === "Scheduled")));
}

function mergeMeeting(row, index, targets) {
  openEditor("Merge meetings?", ({ target }) => {
    const kept = targets.find((candidate) => String(candidate.index) === target);
    return save("/api/meeting/merge", {
      index, expected: row, keep_index: kept.index, keep_expected: kept.row
    });
  }, "Confirm merge");
  $("#fields").append(element("p", "Remove " + meetingDetails(row)));
  const picker = field("target", "Meeting to keep", String(targets[0].index),
    targets.map((target) => [String(target.index), meetingDetails(target.row)]));
  const preview = element("p", "");
  preview.style.whiteSpace = "pre-wrap";
  picker.onchange = () => {
    const kept = targets.find((target) => String(target.index) === picker.value).row;
    const remarks = [kept.Remark, row.Remark].filter(Boolean).join("\n");
    preview.textContent = remarks ? "Merged remark\n" + remarks : "No remarks to merge.";
  };
  picker.onchange();
  $("#fields").append(preview);
}

async function toggleMeetingStatus(row, index, nextStatus) {
  try {
    await save("/api/meeting", { index, meeting: { ...row, Status: nextStatus } });
    render(index);
  } catch (error) {
    $("#message").textContent = error.message;
  }
}

function dropMeetingIntoStatus(row, index, targetStatus) {
  if (!targetStatus || row.Status === targetStatus) return;
  if ((targetStatus === "Scheduled" || targetStatus === "Complete") && !row["Meeting date"]) {
    editMeeting({ ...row, Status: targetStatus }, index, "Meeting date");
    return;
  }
  toggleMeetingStatus(row, index, targetStatus);
}

function showMeetingMenu(row, index, targets, x, y) {
  const actions = compactMeetings.matches
    ? [["Open Barangay status", () => openBarangay(row.Barangay)], ["Edit meeting", () => editMeeting(row, index)]]
    : [["Edit meeting", () => editMeeting(row, index)]];
  for (const status of meetingLanes) {
    if (status !== row.Status) {
      actions.push(["Mark " + status.toLowerCase(), () => dropMeetingIntoStatus(row, index, status)]);
    }
  }
  actions.push(["Delete meeting", () => deleteMeeting(row, index)]);
  if (targets.length) actions.push(["Merge meeting", () => mergeMeeting(row, index, targets)]);
  showContextMenu("Meeting actions", actions, x, y);
}

function showContextMenu(label, actions, x, y) {
  meetingMenu.hidePopover();
  meetingMenu.setAttribute("aria-label", label);
  meetingMenu.replaceChildren(...actions.map(([title, action]) => {
    const button = element("button", title);
    button.type = "button";
    button.onclick = () => {
      meetingMenu.hidePopover();
      action();
    };
    return button;
  }));
  meetingMenu.showPopover();
  meetingMenu.style.left = Math.max(0, Math.min(x, innerWidth - meetingMenu.offsetWidth - 8)) + "px";
  meetingMenu.style.top = Math.max(0, Math.min(y, innerHeight - meetingMenu.offsetHeight - 8)) + "px";
  meetingMenu.firstElementChild.focus({ preventScroll: true });
}

function enableContactEdit(cell, row, key, label) {
  cell.classList.add("editable-contact");
  const openMenu = (x, y) => showContextMenu(label + " actions", [["Edit", () => {
    const expected = row[key];
    openEditor(`Edit ${label} · ${row["Barangay Name"]}`, ({ value }) =>
      save("/api/contact", { number: row["No."], field: key, expected, value }));
    const input = field("value", label, expected);
    input.focus();
    input.select();
  }]], x, y);
  cell.tabIndex = 0;
  cell.title = "Right-click to edit " + label;
  cell.oncontextmenu = (event) => {
    event.preventDefault();
    openMenu(event.clientX, event.clientY);
  };
  cell.onkeydown = (event) => {
    if (event.key !== "ContextMenu" && !(event.shiftKey && event.key === "F10")) return;
    event.preventDefault();
    const bounds = cell.getBoundingClientRect();
    openMenu(bounds.left, bounds.bottom);
  };
}

function addRow(cells, edit) {
  const row = document.createElement("tr");
  for (const value of cells) {
    const cell = element("td", "");
    if (value instanceof Node) cell.append(value);
    else cell.textContent = value;
    row.append(cell);
  }
  const headers = $("thead").rows[0].cells;
  if (cells.length < headers.length) row.append(document.createElement("td"));
  if (edit) {
    const button = element("button", "Edit");
    button.onclick = edit;
    row.lastChild.append(button);
  }
  Array.from(row.cells).forEach((cell, index) => {
    cell.dataset.label = headers[index].getAttribute?.("data-col-title") || headers[index].textContent;
  });
  $("tbody").append(row);
  return row;
}

function openBarangay(name) {
  $("#search").value = name;
  switchView("barangays");
  const row = Array.from($("tbody").rows).find((item) => item.querySelector(".roster-desktop-name")?.textContent === name);
  if (row) {
    row.classList.add("selected-barangay");
    row.tabIndex = -1;
    row.focus();
  }
}

function outreachBadge(row, field, label, flippedIndex) {
  const value = row[field] || "No";
  const key = row["No."] + ":" + field;
  const badge = element("button", value);
  badge.type = "button";
  badge.className = "badge" + (value === "Yes" ? " complete" : "");
  badge.setAttribute("aria-label", label + ": " + value +
    ". Set to " + (value === "Yes" ? "No" : "Yes"));
  if (key === flippedIndex) badge.classList.add("flipped");
  badge.onclick = async () => {
    badge.disabled = true;
    try {
      await save("/api/outreach-toggle", { number: row["No."], field });
      render(key);
    } catch (error) {
      $("#message").textContent = error.message;
      badge.disabled = false;
    }
  };
  return badge;
}

function meetingMinutes(row) {
  const time = (row.Time || "").match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!time) return 1440;
  const hours = Number(time[1]) % 12 + (time[3].toUpperCase() === "PM" ? 12 : 0);
  return hours * 60 + Number(time[2]);
}

const dateLabel = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });
const dayLabel = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "UTC" });

function recipientAddresses(value) {
  const addresses = value?.match(/[\w.!#$%&'*+/=?^`{|}~-]+@[\w-]+(?:\.[\w-]+)+/g) ?? [];
  return [...new Set(addresses.map((address) => address.toLowerCase()))];
}

function meetingDraft(rows, today, meetingMinutes, general = false) {
  const ordered = [...rows].sort((a, b) => {
    const dateOrder = (a.meeting["Meeting date"] || "").localeCompare(b.meeting["Meeting date"] || "");
    return dateOrder || meetingMinutes(a.meeting) - meetingMinutes(b.meeting);
  });
  const bcc = [...new Set(ordered.flatMap(({ addresses }) =>
    addresses.map((address) => address.toLowerCase())))].join(", ");
  if (general) {
    return { bcc, message: "Good morning po!\n\n\n\nMaraming salamat po!\n\nHans Aragona\nCity Mayor’s Office" };
  }
  const dates = [...new Set(ordered
    .map(({ meeting }) => meeting["Meeting date"])
    .filter((value) => Number.isFinite(Date.parse(value))))];
  const formattedDates = dates.map((value) => dateLabel.format(Date.parse(value)));
  const singleDate = dates.length === 1;
  const when = singleDate
    ? (dates[0] === today ? "today" : "on " + formattedDates[0])
    : "on the scheduled dates below";
  const meetDate = singleDate
    ? ` sa ${formattedDates[0]}`
    : formattedDates.length ? ` sa mga petsang ${formattedDates.join(", ")}` : "";
  const schedule = ordered.map(({ meeting }) => {
    const date = meeting["Meeting date"] || "";
    const parsed = Date.parse(date);
    return [meeting.Barangay, date || "Date pending",
      Number.isFinite(parsed) ? dayLabel.format(parsed) : "", meeting.Time || "Time pending"].join(" | ");
  }).join("\n");
  const message = `Good morning po!

I would like to confirm whether you are available for your scheduled online meeting ${when}. If you are unavailable, please let me know when you are available.

Via Google Meet po ang ating meeting tungkol sa site collection${meetDate}.

Join the meeting on Google Meet: https://meet.google.com/air-rukd-nkw

For your reference, here’s the meeting advisory: https://drive.google.com/file/d/1NRSkWMvUub-ugthszr2gXZI9903xFIa1/view?usp=sharing

Here is the schedule for the selected barangays:

Barangay | Meeting date | Day | Time
${schedule}

Maraming salamat po!

Hans Aragona
City Mayor’s Office`;
  return { bcc, message };
}

function recipientMobiles(value) {
  const numbers = (value || "").split(/[,/;\r\n]+/).flatMap((raw) => {
    const match = raw.replace(/[\s()-]/g, "").match(/^(?:\+?63|0)?(9[0-9]{9})$/);
    return match ? ["+63" + match[1]] : [];
  });
  return [...new Set(numbers)];
}

function meetingTexts(selection, barangayView = false) {
  const byMobile = new Map();
  for (const [meeting, mobiles] of selection) {
    const date = Date.parse(meeting["Meeting date"]);
    const detail = [meeting.Barangay, Number.isFinite(date) && dateLabel.format(date),
      meeting.Status === "Scheduled" ? meeting.Time || "Time pending" : meeting.Status].filter(Boolean);
    for (const mobile of mobiles) {
      if (!byMobile.has(mobile)) byMobile.set(mobile, new Set());
      byMobile.get(mobile).add(barangayView ? meeting.Barangay : detail.join(" – "));
    }
  }
  return new Map([...byMobile].map(([mobile, details]) => [mobile,
    [barangayView
      ? "Good day po! This is Hans from the Baguio City Mayor’s Office regarding WasteConnect."
      : "Good day po! This is Hans from the Baguio City Mayor’s Office regarding our WasteConnect meeting.",
      ...details, "Please let us know if you have any questions or need to coordinate a schedule. Maraming salamat po!"].join("\n\n")]));
}

const barangayMessageTemplate = `Hello po! I am Hans from the Baguio City Mayor’s Office. May I know when you are available for an online meeting to confirm the collection sites/staging areas for Barangay <Barangay>?

Please let me know your availability.

Maraming salamat po!`;

function barangayTemplateTexts(selection, template) {
  if (!template.trim()) throw new Error("Enter a message template.");
  const namesByMobile = new Map();
  for (const [row, mobiles] of selection) {
    for (const mobile of mobiles) {
      if (!namesByMobile.has(mobile)) namesByMobile.set(mobile, new Set());
      namesByMobile.get(mobile).add(row.Barangay);
    }
  }
  return new Map([...namesByMobile].map(([mobile, names]) =>
    [mobile, template.replaceAll("<Barangay>", () => [...names].join(", "))]));
}

function openTextExport() {
  const barangayView = view === "barangays";
  const selection = selectedMessageRows();
  const messages = barangayView
    ? barangayTemplateTexts(selection, barangayMessageTemplate)
    : meetingTexts(selection);
  openEditor(barangayView ? "Review barangay texts" : "Review meeting texts", (values) => {
    const common = values.messageMode === "common";
    const batch = [...messages.keys()].map((mobile) => ({
      mobile,
      message: common ? values.commonMessage : values[mobile]
    }));
    if (batch.some(({ message }) => !message.trim())) {
      throw new Error(common ? "Enter a common message." : "Enter a message for every mobile number.");
    }
    const file = new Blob([JSON.stringify({ messages: batch }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${barangayView ? "barangay" : "meeting"}-texts-${manilaDate.format(new Date())}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, "Download JSON");
  const mode = field("messageMode", "Message type", "personalized", [
    ["personalized", "Personalized messages"],
    ["common", "One common message for all"]
  ]);
  function addMessage(name, title, message) {
    const label = element("label", title);
    const input = document.createElement("textarea");
    input.name = name;
    input.rows = 5;
    input.required = true;
    input.value = message;
    label.append(input);
    $("#fields").append(label);
    return { label, input };
  }
  const common = addMessage("commonMessage", "Message for all selected mobile numbers", "");
  let template;
  let applyTemplate;
  let templateHelp;
  if (barangayView) {
    template = addMessage("messageTemplate", "Personalized message template", barangayMessageTemplate);
    template.input.required = false;
    templateHelp = element("p", "Use <Barangay> for each recipient’s barangay name. Shared numbers include all selected barangay names. Applying replaces all individual message edits below.");
    applyTemplate = element("button", "Apply template to all");
    applyTemplate.type = "button";
    $("#fields").append(templateHelp, applyTemplate);
  }
  const personalized = [...messages].map(([mobile, message]) => addMessage(mobile, mobile, message));
  if (applyTemplate) applyTemplate.onclick = () => {
    try {
      const updated = barangayTemplateTexts(selection, template.input.value);
      for (const { input } of personalized) input.value = updated.get(input.name);
      $("#error").textContent = "";
    } catch (error) {
      $("#error").textContent = error.message;
    }
  };
  function updateMessageMode() {
    const useCommon = mode.value === "common";
    common.input.disabled = common.label.hidden = !useCommon;
    if (template) {
      template.input.disabled = template.label.hidden = useCommon;
      templateHelp.hidden = applyTemplate.hidden = useCommon;
    }
    for (const { label, input } of personalized) {
      input.disabled = label.hidden = useCommon;
    }
    $("#error").textContent = "";
  }
  mode.onchange = updateMessageMode;
  updateMessageMode();
}

function setMeetingSelection(mode) {
  selectionMode = mode;
  meetingSelection.clear();
  $("#email-selection").setAttribute("aria-pressed", String(mode === "email"));
  $("#email-actions").hidden = !mode;
}

function updateMeetingSelection() {
  const label = { email: "Email draft", text: "Text JSON", csv: "CSV for Sheets" }[selectionMode];
  $("#email-selection-status").textContent = `${label} · ${meetingSelection.size} selected`;
  $("#email-confirm").disabled = !meetingSelection.size;
}

function selectedMessageRows() {
  return new Map([...meetingSelection].map(([row, recipients]) =>
    [view === "barangays" ? { Barangay: row["Barangay Name"] } : row, recipients]));
}

function contactRecipients(contact) {
  return selectionMode === "text"
    ? recipientMobiles(contact["Official Contact Number of Punong Barangay"])
    : recipientAddresses(contact["Barangay Email Address"]);
}

function recipientChoice(row, name, recipients) {
  const nameLabel = element("span", name);
  const choice = element("label", "");
  choice.className = "meeting-email-choice";
  if (selectionMode === "csv" || recipients?.length) {
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = meetingSelection.has(row);
    checkbox.onchange = () => {
      if (checkbox.checked) meetingSelection.set(row, recipients);
      else meetingSelection.delete(row);
      updateMeetingSelection();
    };
    choice.append(checkbox, nameLabel);
  } else {
    choice.append(nameLabel, element("small", selectionMode === "text" ? "No valid mobile on file" : "No email on file"));
  }
  return choice;
}

function selectedRowsCsv(tab, rows) {
  if (!["meetings", "barangays"].includes(tab)) throw new Error("Choose Meetings or Barangay status.");
  const roster = tab === "barangays";
  const headers = roster
    ? ["Barangay", "Email address", "Barangay phone", "Punong Barangay", "Punong Barangay phone"]
    : ["Barangay", "Meeting date", "Day", "Time", "Status", "Remark"];
  const keys = ["Barangay Name", "Barangay Email Address", "Official Barangay Landline or Barangay CP Number",
    "Name of Punong Barangay", "Official Contact Number of Punong Barangay"];
  const values = rows.map((row) => {
    if (roster) return keys.map((key) => row[key]);
    const date = Date.parse(row["Meeting date"]);
    return [row.Barangay, row["Meeting date"], Number.isFinite(date) ? weekday.format(date) : "",
      row.Time, row.Status, row.Remark];
  });
  return "\ufeff" + [headers, ...values].map((cells) =>
    cells.map((value) => '"' + String(value ?? "").replaceAll('"', '""') + '"').join(",")
  ).join("\r\n") + "\r\n";
}

function exportSelectedCsv() {
  const file = new Blob([selectedRowsCsv(view, [...meetingSelection.keys()])], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${view === "meetings" ? "meetings" : "barangay-contacts"}-${manilaDate.format(new Date())}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function renderOutreachChart() {
  const selected = new Set([...document.querySelectorAll("#outreach-chart-filter input:checked")]
    .map((input) => input.value));
  const series = [
    ["Email sent", "Emailed", "Not marked emailed", "#315d43"],
    ["isTextSent", "Texted", "Not marked texted", "#7956a0"],
    ["isreplied", "Replied by text", "Not marked replied", "#92702f"],
    ["isMeeting", "Has meeting", "Not marked as having a meeting", "#356b86"]
  ].filter(([key]) => selected.has(key));
  const total = state.barangays.length;
  const rows = series.map(([key, yesLabel, noLabel, color]) => {
    const yes = state.barangays.filter((row) => row[key] === "Yes").length;
    const no = total - yes;
    const yesPercent = total ? yes / total * 100 : 0;
    const item = element("li", "");
    const head = element("div", "");
    head.className = "outreach-bar-head";
    const label = element("span", yesLabel);
    label.className = "outreach-bar-label";
    const counts = element("span", `Yes: ${yes} · ${noLabel}: ${no}`);
    counts.className = "outreach-bar-counts";
    head.append(label, counts);
    const bar = element("span", "");
    bar.className = "outreach-bar";
    bar.setAttribute("role", "img");
    bar.setAttribute("aria-label", `${yesLabel}: ${yes}, ${noLabel}: ${no}`);
    const fill = element("span", "");
    fill.className = "outreach-bar-fill";
    fill.style.width = `${yesPercent}%`;
    fill.style.background = color;
    bar.append(fill);
    item.append(head, bar);
    return item;
  });
  $("#outreach-bars").replaceChildren(...(rows.length ? rows : [element("li", "Select an outreach status to show its breakdown.")]));
}

$("#outreach-chart-filter").onchange = renderOutreachChart;

function meetingDashboard(meetings, barangays) {
  const rosterNames = new Set(barangays.map((row) => row["Barangay Name"].trim()));
  const barangayStatuses = new Map();
  const priority = { "Not set": 1, Scheduled: 2, Complete: 3 };
  const dailyMeetings = new Map();
  const meetingCounts = { Scheduled: 0, Complete: 0, "Not set": 0 };
  for (const meeting of meetings) {
    const status = meeting.Status;
    if (Object.hasOwn(meetingCounts, status)) meetingCounts[status]++;
    const name = meeting.Barangay.trim();
    if (name && rosterNames.has(name) && priority[status] > (priority[barangayStatuses.get(name)] ?? 0)) {
      barangayStatuses.set(name, status);
    }
    const date = meeting["Meeting date"];
    if (date && (status === "Scheduled" || status === "Complete")) {
      if (!dailyMeetings.has(date)) dailyMeetings.set(date, []);
      dailyMeetings.get(date).push(meeting);
    }
  }
  const barangayCounts = { Complete: 0, Scheduled: 0, "Not set": 0, "No meeting": rosterNames.size - barangayStatuses.size };
  for (const status of barangayStatuses.values()) barangayCounts[status]++;
  const meetingNames = new Set(meetings.map((row) => row.Barangay));
  const noMovementCount = barangays.filter((row) => !meetingNames.has(row["Barangay Name"])).length;
  const hasMovementCount = barangays.length - noMovementCount;
  return { meetingCounts, barangayCounts, dailyMeetings, barangayTotal: rosterNames.size, noMovementCount, hasMovementCount };
}

let dashboardRefreshing = false;
async function refreshDashboard() {
  const refreshButton = $("#dashboard-refresh");
  if (dashboardRefreshing || view !== "dashboard" || document.hidden || editor.open) return;
  dashboardRefreshing = true;
  if (refreshButton) refreshButton.disabled = true;
  const previous = state;
  try {
    const response = await fetch("/api/state", { cache: "no-store" });
    if (!response.ok) throw new Error("Could not refresh");
    const latest = await response.json();
    // A save or navigation during the request takes precedence over this response.
    if (view !== "dashboard" || state !== previous || editor.open) return;
    state = latest;
    renderDashboard();
    $("#dashboard-sync").textContent = "Updated · Last checked " + new Date().toLocaleTimeString("en-PH", { timeZone: "Asia/Manila" });
  } catch {
    if (view === "dashboard") $("#dashboard-sync").textContent = "Refresh failed — showing the last loaded data.";
  } finally {
    dashboardRefreshing = false;
    if (refreshButton) refreshButton.disabled = false;
  }
}
$("#dashboard-refresh").onclick = refreshDashboard;

function pieRingData(segments, total) {
  const safeTotal = total || 0;
  let end = 0;
  const slices = [];
  const items = segments.map(([label, count, color]) => {
    if (count && safeTotal) {
      const start = end;
      end += count;
      slices.push(`${color} ${start / safeTotal * 100}% ${end / safeTotal * 100}%`);
    }
    const item = element("li", `${label}: ${count}`);
    item.style.setProperty("--swatch", color);
    return item;
  });
  return {
    background: slices.length ? `conic-gradient(${slices.join(", ")})` : "#eee8da",
    items
  };
}

function renderPie(pieSelector, legendSelector, segments, total) {
  const { background, items } = pieRingData(segments, total);
  $(legendSelector).replaceChildren(...items);
  $(pieSelector).style.background = background;
}

function renderDualPie(pieSelector, legendSelector, outerSegments, innerSegments, total) {
  const outer = pieRingData(outerSegments, total);
  const inner = pieRingData(innerSegments, total);
  const outerRing = element("span", "");
  outerRing.className = "pie-ring outer";
  outerRing.style.background = outer.background;
  const innerRing = element("span", "");
  innerRing.className = "pie-ring inner";
  innerRing.style.background = inner.background;
  $(pieSelector).replaceChildren(outerRing, innerRing);
  $(legendSelector).replaceChildren(...outer.items, ...inner.items);
}

function renderDashboard() {
  renderOutreachChart();
  const dayCard = $("#day-card");
  dayCard.hidePopover();
  const { meetings, barangays } = state;
  const { barangayCounts, dailyMeetings, barangayTotal, noMovementCount, hasMovementCount } = meetingDashboard(meetings, barangays);
  const summary = [
    ["Has movement", hasMovementCount],
    ["No movement", noMovementCount],
    ["Completed barangays", barangayCounts.Complete],
    ["Scheduled", barangayCounts.Scheduled],
    ["Not set", barangayCounts["Not set"]]
  ];
  $("#summary").replaceChildren(...summary.map(([label, count]) => {
    const card = element("div", "");
    card.className = "metric";
    card.append(element("strong", count), label);
    return card;
  }));
  const yes = (key) => barangays.filter((row) => row[key] === "Yes").length;
  const emailed = yes("Email sent");
  const texted = yes("isTextSent");
  const replied = yes("isreplied");
  renderDualPie("#email-pie", "#email-legend", [
    ["Outer · Emailed", emailed, "#315d43"],
    ["Outer · Not emailed", barangayTotal - emailed, "#d7c7a8"]
  ], [
    ["Inner · Replied", replied, "#92702f"],
    ["Inner · Not replied", barangayTotal - replied, "#e6decb"]
  ], barangayTotal);
  renderDualPie("#text-pie", "#text-legend", [
    ["Outer · Texted", texted, "#7956a0"],
    ["Outer · Not texted", barangayTotal - texted, "#d7c7a8"]
  ], [
    ["Inner · Replied", replied, "#92702f"],
    ["Inner · Not replied", barangayTotal - replied, "#e6decb"]
  ], barangayTotal);
  renderPie("#movement-pie", "#movement-legend", [
    ["Completed", barangayCounts.Complete, "#315d43"],
    ["Scheduled", barangayCounts.Scheduled, "#7956a0"],
    ["Not set", barangayCounts["Not set"], "#858d58"],
    ["No movement", barangayCounts["No meeting"], "#d7c7a8"]
  ], barangayTotal);
  const days = [...dailyMeetings].sort(([a], [b]) => a.localeCompare(b));
  const maxCount = Math.max(1, ...days.map(([, entries]) => entries.length));
  $("#daily-meetings").replaceChildren(...(days.length ? days.map(([date, entries]) => {
    const count = entries.length;
    const item = element("li", "");
    const bar = element("span", "");
    bar.className = "daily-bar";
    bar.setAttribute("aria-hidden", "true");
    bar.style.width = `${count / maxCount * 100}%`;
    const complete = entries.filter((meeting) => meeting.Status === "Complete").length;
    const completedSegment = element("span", "");
    completedSegment.className = "daily-bar-complete";
    completedSegment.style.width = `${complete / count * 100}%`;
    bar.append(completedSegment);
    const toggle = element("button", "");
    toggle.type = "button";
    toggle.className = "daily-toggle";
    toggle.setAttribute("aria-label", `${date}: ${complete} complete, ${count - complete} scheduled`);
    toggle.setAttribute("popovertarget", "day-card");
    const day = element("time", date);
    day.dateTime = date;
    toggle.append(day, bar, element("strong", count));
    const breakdown = element("ul", "");
    breakdown.className = "daily-breakdown";
    entries.sort((a, b) => meetingMinutes(a) - meetingMinutes(b));
    for (const meeting of entries) {
      const entry = element("li", "");
      const status = element("span", meeting.Status);
      status.className = "badge " + meeting.Status.toLowerCase();
      const timing = element("span", (meeting.Time || "Time pending") + " · ");
      timing.append(status);
      entry.append(element("strong", meeting.Barangay), timing);
      if (meeting.Remark) entry.append(element("small", meeting.Remark));
      breakdown.append(entry);
    }
    toggle.addEventListener("click", (event) => {
      event.preventDefault();
      const wasOpen = dayCard.matches(":popover-open");
      if (wasOpen) {
        dayCard.hidePopover();
        if (dayCard.dataset.date === date) return;
      }
      dayCard.dataset.date = date;
      dayCard.replaceChildren(element("h3", date), breakdown);
      dayCard.showPopover({ source: toggle });
      const bounds = toggle.getBoundingClientRect();
      dayCard.style.left = Math.max(8, Math.min(bounds.left, innerWidth - dayCard.offsetWidth - 8)) + "px";
      const above = bounds.top - dayCard.offsetHeight - 8;
      dayCard.style.top = Math.max(8, above >= 8 ? above : Math.min(bounds.bottom + 8, innerHeight - dayCard.offsetHeight - 8)) + "px";
    });
    item.append(toggle);
    return item;
  }) : [element("li", "No dated meetings yet.")]));
}

const meetingLanes = ["Scheduled", "Complete", "Not set"];
let draggedMeeting = null;
let suppressCardClick = false;
let dropPlaceholder = null;

function clearDragState() {
  draggedMeeting?.card?.classList?.remove("is-dragging");
  for (const lane of document.querySelectorAll?.(".meeting-lane.is-drop-target") ?? []) {
    lane.classList.remove("is-drop-target");
  }
  dropPlaceholder?.remove?.();
  dropPlaceholder = null;
  draggedMeeting = null;
}

function statusClass(status) {
  return status === "Not set" ? "not-set" : status.toLowerCase();
}

function meetingCardMeta(row, day) {
  const meta = document.createElement("div");
  meta.className = "meeting-card-meta";
  const when = element("p", "");
  when.className = "meeting-card-when";
  when.append(element("time", row["Meeting date"] || "Date pending"), document.createTextNode(" · " + day));
  const time = element("p", row.Time || "Time pending");
  time.className = "meeting-card-time";
  meta.append(when, time);
  return meta;
}

function meetingCard(row, index, day, ordered, recipients, flippedIndex) {
  const card = document.createElement("article");
  card.className = "meeting-card " + statusClass(row.Status);

  if (selectionMode) {
    card.classList.add("selecting");
    card.append(recipientChoice(row, row.Barangay, recipients), meetingCardMeta(row, day));
    if (row.Remark) {
      const remark = element("p", row.Remark);
      remark.className = "meeting-card-remark";
      card.append(remark);
    }
    return card;
  }

  const header = document.createElement("div");
  header.className = "meeting-card-header";
  const edit = element("button", "Edit");
  edit.type = "button";
  edit.className = "meeting-card-edit";
  edit.onclick = (event) => {
    event.stopPropagation();
    editMeeting(row, index);
  };
  header.append(element("h3", row.Barangay), edit);
  card.append(header, meetingCardMeta(row, day));
  if (row.Remark) {
    const remark = element("p", row.Remark);
    remark.className = "meeting-card-remark";
    card.append(remark);
  }

  if (!compactMeetings.matches) {
    card.draggable = true;
    card.ondragstart = (event) => {
      if (selectionMode || compactMeetings.matches) {
        event.preventDefault();
        return;
      }
      clearDragState();
      draggedMeeting = { row, index, card };
      suppressCardClick = true;
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", String(index));
      }
      dropPlaceholder = document.createElement("div");
      dropPlaceholder.className = "meeting-drop-placeholder";
      const markDragging = () => {
        if (draggedMeeting?.card === card) card.classList.add("is-dragging");
      };
      if (typeof requestAnimationFrame === "function") requestAnimationFrame(markDragging);
      else markDragging();
    };
    card.ondragend = () => {
      clearDragState();
      suppressCardClick = true;
      setTimeout(() => { suppressCardClick = false; }, 50);
    };
  }

  const targets = meetingMergeTargets(row, index, ordered);
  card.tabIndex = 0;
  card.setAttribute("aria-label", [
    row.Barangay, row["Meeting date"] || "date pending", row.Time || "time pending", row.Status, row.Remark
  ].filter(Boolean).join(", "));
  card.oncontextmenu = (event) => {
    event.preventDefault();
    if (draggedMeeting) clearDragState();
    showMeetingMenu(row, index, targets, event.clientX, event.clientY);
  };
  const activate = () => {
    if (compactMeetings.matches) {
      const bounds = card.getBoundingClientRect();
      showMeetingMenu(row, index, targets, bounds.left + 8, bounds.top + 8);
    } else {
      openBarangay(row.Barangay);
    }
  };
  card.onclick = (event) => {
    if (draggedMeeting || suppressCardClick) return;
    if (!event.target.closest("button")) activate();
  };
  card.onkeydown = (event) => {
    if (event.target === card && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      activate();
    }
  };
  if (index === flippedIndex) card.focus({ preventScroll: true });
  return card;
}

function renderMeetingBoard(flippedIndex) {
  const { meetings, barangays } = state;
  const board = $("#meeting-board");
  const filter = $("#filter").value;
  const query = $("#search").value.trim().toLowerCase();
  const matches = (...values) => values.some((value) => value.toLowerCase().includes(query));
  const selectedDay = $("#meeting-day").value;
  const selectedDate = $("#meeting-date").value;
  const currentDate = manilaDate.format(new Date());
  const today = selectedDay === "today" ? currentDate : "";

  const ordered = meetings.map((row, index) => ({ row, index }));
  const rank = (row) => {
    if (row.Status === "Scheduled") return row["Meeting date"] >= currentDate ? 0 : 1;
    if (row.Status === "Complete") return 4;
    return row["Meeting date"] ? 2 : 3;
  };
  ordered.sort(({ row: a }, { row: b }) => {
    const group = rank(a);
    const groupOrder = group - rank(b);
    if (groupOrder) return groupOrder;
    const dateOrder = (a["Meeting date"] || "").localeCompare(b["Meeting date"] || "");
    const timeOrder = meetingMinutes(a) - meetingMinutes(b);
    return group === 0 ? dateOrder || timeOrder : -(dateOrder || timeOrder);
  });

  const recipientsByBarangay = new Map();
  if (selectionMode) {
    for (const contact of barangays) {
      const name = contact["Barangay Name"];
      const recipients = contactRecipients(contact);
      recipientsByBarangay.set(name, [...(recipientsByBarangay.get(name) ?? []), ...recipients]);
    }
  }

  clearDragState();
  const lanes = new Map(meetingLanes.map((status) => {
    const lane = document.createElement("section");
    lane.className = "meeting-lane " + statusClass(status);
    lane.setAttribute("aria-label", status + " meetings");
    const heading = document.createElement("h2");
    heading.className = "meeting-lane-heading";
    const count = element("span", "0");
    count.className = "meeting-lane-count";
    heading.append(element("span", status), count);
    const cards = document.createElement("div");
    cards.className = "meeting-cards";
    let dragDepth = 0;
    const canDropHere = () => Boolean(
      draggedMeeting && !selectionMode && !compactMeetings.matches && draggedMeeting.row.Status !== status
    );
    lane.ondragenter = (event) => {
      if (!canDropHere()) return;
      event.preventDefault();
      if (!lane.classList.contains?.("is-drop-target")) dragDepth = 0;
      dragDepth++;
      lane.classList.add("is-drop-target");
      if (dropPlaceholder && dropPlaceholder.parentNode !== cards) cards.append(dropPlaceholder);
    };
    lane.ondragover = (event) => {
      if (!canDropHere()) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
      lane.classList.add("is-drop-target");
      if (dropPlaceholder && dropPlaceholder.parentNode !== cards) cards.append(dropPlaceholder);
    };
    lane.ondragleave = (event) => {
      if (!canDropHere()) return;
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0 || (event.relatedTarget && !lane.contains(event.relatedTarget))) {
        dragDepth = 0;
        lane.classList.remove("is-drop-target");
        if (dropPlaceholder?.parentNode === cards) dropPlaceholder.remove();
      }
    };
    lane.ondrop = (event) => {
      if (!canDropHere()) return;
      event.preventDefault();
      dragDepth = 0;
      const active = draggedMeeting;
      clearDragState();
      if (active) dropMeetingIntoStatus(active.row, active.index, status);
    };
    lane.append(heading, cards);
    return [status, { lane, cards, count }];
  }));
  board.replaceChildren(...[...lanes.values()].map(({ lane }) => lane));

  let visible = 0;
  for (const { row, index } of ordered) {
    if (!matches(row.Barangay) || (filter && row.Status !== filter)) continue;
    const date = row["Meeting date"];
    const timestamp = Date.parse(date);
    const day = Number.isFinite(timestamp) ? weekday.format(timestamp) : "Day pending";
    const matchesDay = today ? date === today : !selectedDay || day === selectedDay;
    if (!matchesDay || (selectedDate && date !== selectedDate)) continue;
    const lane = lanes.get(row.Status);
    if (!lane) continue;
    const recipients = selectionMode ? recipientsByBarangay.get(row.Barangay) : null;
    lane.cards.append(meetingCard(row, index, day, ordered, recipients, flippedIndex));
    visible++;
  }
  for (const [status, { cards, count }] of lanes) {
    count.textContent = String(cards.childElementCount);
    if (!cards.childElementCount) {
      cards.append(element("p", filter && status !== filter ? "Hidden by filter" : "No meetings"));
    }
  }
  if (selectionMode) {
    $("#email-select-all").disabled = !document.querySelector(".meeting-email-choice input");
    updateMeetingSelection();
  }
  $("#message").textContent = visible ? "" : "No matching records.";
}

const rosterColumns = [
  { id: "no", label: "No.", value: (row) => String(row["No."] ?? "") },
  { id: "barangay", label: "Barangay", value: (row) => String(row["Barangay Name"] ?? "") },
  { id: "email", label: "Email address", value: (row) => String(row["Barangay Email Address"] ?? "") },
  { id: "barangayPhone", label: "Barangay phone", value: (row) => String(row["Official Barangay Landline or Barangay CP Number"] ?? "").trim() },
  { id: "punongBarangay", label: "Punong Barangay", value: (row) => String(row["Name of Punong Barangay"] ?? "") },
  { id: "punongBarangayPhone", label: "Punong Barangay phone", value: (row) => String(row["Official Contact Number of Punong Barangay"] ?? "").trim() },
  { id: "hasMeeting", label: "Has meeting", value: (row) => row.isMeeting || "No" },
  { id: "hasMovement", label: "Has movement", value: (row, movementNames) => movementNames.has(row["Barangay Name"]) ? "Yes" : "No" },
  { id: "emailed", label: "Emailed", value: (row) => row["Email sent"] || "No" },
  { id: "texted", label: "Texted", value: (row) => row.isTextSent || "No" },
  { id: "replied", label: "Replied by text", value: (row) => row.isreplied || "No" }
];
const columnFilters = new Map();
let activeFilterCol = "";
const filterPopover = document.createElement("div");
filterPopover.id = "column-filter-popover";
filterPopover.className = "column-filter-popover";
filterPopover.hidden = true;
filterPopover.setAttribute("role", "dialog");
filterPopover.setAttribute("aria-label", "Column filter");
document.body.append(filterPopover);

function displayFilterValue(value) {
  return value === "" ? "(Blank)" : value;
}

function collectColumnValues(col, barangays, movementNames) {
  const counts = new Map();
  for (const row of barangays) {
    const val = col.value(row, movementNames);
    counts.set(val, (counts.get(val) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, label: displayFilterValue(value), count }))
    .sort((a, b) => {
      if (a.value === "" && b.value !== "") return 1;
      if (b.value === "" && a.value !== "") return -1;
      if (col.id === "no") {
        const numA = Number(a.value);
        const numB = Number(b.value);
        if (Number.isFinite(numA) && Number.isFinite(numB) && numA !== numB) return numA - numB;
      }
      if ((a.value === "Yes" || a.value === "No") && (b.value === "Yes" || b.value === "No")) {
        return a.value === b.value ? 0 : a.value === "Yes" ? -1 : 1;
      }
      return a.label.localeCompare(b.label, undefined, { numeric: true, sensitivity: "base" });
    });
}

function pruneColumnFilters(barangays, movementNames) {
  for (const col of rosterColumns) {
    const selected = columnFilters.get(col.id);
    if (!selected) continue;
    const valid = new Set(collectColumnValues(col, barangays, movementNames).map((item) => item.value));
    const hadValues = selected.size > 0;
    const kept = new Set([...selected].filter((value) => valid.has(value)));
    if (hadValues && kept.size === 0) columnFilters.delete(col.id);
    else if (kept.size !== selected.size) columnFilters.set(col.id, kept);
  }
}

function rowMatchesColumnFilters(row, movementNames) {
  for (const col of rosterColumns) {
    const selected = columnFilters.get(col.id);
    if (!selected) continue;
    if (!selected.has(col.value(row, movementNames))) return false;
  }
  return true;
}

function closeColumnFilter(returnFocus = false) {
  if (filterPopover.hidden) return;
  const previousCol = activeFilterCol;
  activeFilterCol = "";
  filterPopover.hidden = true;
  filterPopover.replaceChildren();
  for (const btn of document.querySelectorAll?.("[data-col-filter], #mobile-filters") ?? []) {
    btn.setAttribute("aria-expanded", "false");
  }
  if (!returnFocus) return;
  if (previousCol === "__all__") $("#mobile-filters")?.focus();
  else if (previousCol) document.querySelector?.(`[data-col-filter="${previousCol}"]`)?.focus();
}

function buildColumnFilterSection(col, entries, { showLegend, onClearClose }) {
  const fieldset = document.createElement("fieldset");
  fieldset.className = "col-filter-fieldset";
  const legend = element("legend", col.label);
  if (!showLegend) legend.className = "sr-only";
  fieldset.append(legend);

  let searchInput = null;
  if (entries.length > 8) {
    searchInput = document.createElement("input");
    searchInput.type = "search";
    searchInput.className = "col-filter-search";
    searchInput.placeholder = "Search values";
    searchInput.setAttribute("aria-label", `Search ${col.label} values`);
    fieldset.append(searchInput);
  }

  const controls = document.createElement("div");
  controls.className = "col-filter-actions";
  const selectAll = element("button", "Select all");
  selectAll.type = "button";
  const uncheckAll = element("button", "Uncheck all");
  uncheckAll.type = "button";
  const clearBtn = element("button", "Clear");
  clearBtn.type = "button";
  controls.append(selectAll, uncheckAll, clearBtn);
  fieldset.append(controls);

  const list = document.createElement("div");
  list.className = "col-filter-list";
  const items = entries.map((entry) => {
    const label = document.createElement("label");
    label.className = "col-filter-option";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    const active = columnFilters.get(col.id);
    checkbox.checked = !active || active.has(entry.value);
    checkbox.onchange = () => {
      const next = new Set(columnFilters.get(col.id) ?? entries.map((item) => item.value));
      if (checkbox.checked) next.add(entry.value);
      else next.delete(entry.value);
      if (next.size === entries.length) columnFilters.delete(col.id);
      else columnFilters.set(col.id, next);
      meetingSelection.clear();
      render();
    };
    const textSpan = element("span", entry.label);
    const countSpan = element("small", `(${entry.count})`);
    label.append(checkbox, textSpan, countSpan);
    list.append(label);
    return { entry, label, checkbox };
  });
  fieldset.append(list);

  const syncCheckboxes = () => {
    const active = columnFilters.get(col.id);
    for (const { entry, checkbox } of items) {
      checkbox.checked = !active || active.has(entry.value);
    }
  };
  if (searchInput) {
    searchInput.oninput = () => {
      const q = searchInput.value.trim().toLowerCase();
      for (const { entry, label } of items) {
        label.hidden = Boolean(q && !entry.label.toLowerCase().includes(q));
      }
    };
  }
  selectAll.onclick = () => {
    columnFilters.delete(col.id);
    meetingSelection.clear();
    syncCheckboxes();
    render();
  };
  uncheckAll.onclick = () => {
    columnFilters.set(col.id, new Set());
    meetingSelection.clear();
    syncCheckboxes();
    render();
  };
  clearBtn.onclick = () => {
    columnFilters.delete(col.id);
    meetingSelection.clear();
    syncCheckboxes();
    render();
    onClearClose?.();
  };

  return { fieldset, searchInput, focusTarget: searchInput || selectAll };
}

function positionFilterPopover(anchor) {
  filterPopover.hidden = false;
  const bounds = anchor.getBoundingClientRect();
  const width = filterPopover.offsetWidth || 260;
  const height = filterPopover.offsetHeight || 320;
  const maxWidth = typeof innerWidth === "number" ? innerWidth : 1024;
  const maxHeight = typeof innerHeight === "number" ? innerHeight : 768;
  filterPopover.style.left = Math.max(8, Math.min(bounds.left, maxWidth - width - 8)) + "px";
  filterPopover.style.top = Math.max(8, Math.min(bounds.bottom + 6, maxHeight - height - 8)) + "px";
}

function openColumnFilter(colId, anchor) {
  const col = rosterColumns.find((item) => item.id === colId);
  if (!col) return;
  const movementNames = new Set(state.meetings.map((row) => row.Barangay));
  const entries = collectColumnValues(col, state.barangays, movementNames);
  activeFilterCol = colId;
  filterPopover.className = "column-filter-popover";
  filterPopover.setAttribute("aria-label", `Filter ${col.label}`);

  const header = document.createElement("div");
  header.className = "col-filter-head";
  const closeBtn = element("button", "×");
  closeBtn.type = "button";
  closeBtn.className = "col-filter-close";
  closeBtn.setAttribute("aria-label", "Close filter");
  closeBtn.onclick = () => closeColumnFilter(true);
  header.append(element("strong", col.label), closeBtn);

  const { fieldset, focusTarget } = buildColumnFilterSection(col, entries, {
    showLegend: false,
    onClearClose: () => closeColumnFilter(true)
  });
  filterPopover.replaceChildren(header, fieldset);
  for (const btn of document.querySelectorAll?.("[data-col-filter]") ?? []) {
    btn.setAttribute("aria-expanded", String(btn.getAttribute("data-col-filter") === colId));
  }
  positionFilterPopover(anchor);
  focusTarget.focus();
}

function openMobileColumnFilters(anchor) {
  const movementNames = new Set(state.meetings.map((row) => row.Barangay));
  activeFilterCol = "__all__";
  filterPopover.className = "column-filter-popover is-mobile-all";
  filterPopover.setAttribute("aria-label", "Column filters");

  const header = document.createElement("div");
  header.className = "col-filter-head";
  const doneBtn = element("button", "Done");
  doneBtn.type = "button";
  doneBtn.className = "col-filter-done";
  doneBtn.onclick = () => closeColumnFilter(true);
  header.append(element("strong", "Filter columns"), doneBtn);

  const stack = document.createElement("div");
  stack.className = "mobile-filter-stack";
  for (const col of rosterColumns) {
    const details = document.createElement("details");
    details.className = "mobile-col-group";
    if (columnFilters.has(col.id)) details.open = true;
    const summary = document.createElement("summary");
    const active = columnFilters.get(col.id);
    summary.append(element("span", col.label));
    if (active) {
      const badge = element("span", String(active.size));
      badge.className = "col-filter-badge";
      summary.append(badge);
    }
    const entries = collectColumnValues(col, state.barangays, movementNames);
    const { fieldset } = buildColumnFilterSection(col, entries, {
      showLegend: false,
      onClearClose: () => openMobileColumnFilters(anchor)
    });
    details.append(summary, fieldset);
    stack.append(details);
  }
  const clearAll = element("button", "Clear all filters");
  clearAll.type = "button";
  clearAll.className = "mobile-clear-all";
  clearAll.onclick = () => {
    columnFilters.clear();
    $("#search").value = "";
    $("#filter").value = "";
    meetingSelection.clear();
    closeColumnFilter(true);
    render();
  };

  filterPopover.replaceChildren(header, stack, clearAll);
  anchor.setAttribute("aria-expanded", "true");
  positionFilterPopover(anchor);
  doneBtn.focus();
}

document.addEventListener("pointerdown", (event) => {
  if (filterPopover.hidden) return;
  if (filterPopover.contains?.(event.target)) return;
  if (event.target?.closest?.("[data-col-filter], #mobile-filters")) return;
  closeColumnFilter(true);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !filterPopover.hidden) {
    event.preventDefault();
    closeColumnFilter(true);
  }
});

function render(flippedIndex) {
  meetingMenu.hidePopover();
  if (view === "dashboard") {
    closeColumnFilter(false);
    renderDashboard();
    return;
  }
  const { meetings, barangays } = state;
  const filter = $("#filter").value;
  const query = $("#search").value.trim().toLowerCase();
  const matches = (...values) => values.some((value) => value.toLowerCase().includes(query));
  const meetingView = view === "meetings";
  $("#email-selection").hidden = false;
  $("#filter").hidden = !meetingView;
  $(".table-wrap").hidden = meetingView;
  $("#meeting-board").hidden = !meetingView;
  $("table").classList.toggle("roster-table", !meetingView);
  $("#add").hidden = !meetingView || Boolean(selectionMode);
  $("#roster-filter-bar").hidden = meetingView;
  $("#mobile-filters").hidden = meetingView;

  if (meetingView) {
    closeColumnFilter(false);
    renderMeetingBoard(flippedIndex);
    return;
  }

  const movementNames = new Set(meetings.map((row) => row.Barangay));
  pruneColumnFilters(barangays, movementNames);
  const header = document.createElement("tr");
  header.append(...rosterColumns.map((col) => {
    const th = document.createElement("th");
    th.setAttribute("data-col-title", col.label);
    const inner = document.createElement("div");
    inner.className = "th-inner";
    const title = element("span", col.label);
    title.className = "th-label";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "col-filter-btn";
    btn.setAttribute("data-col-filter", col.id);
    btn.setAttribute("aria-label", `Filter ${col.label}`);
    btn.setAttribute("aria-haspopup", "dialog");
    btn.setAttribute("aria-expanded", String(!filterPopover.hidden && activeFilterCol === col.id));
    btn.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 3h12l-4.5 5.2v4.3l-3 1.5V8.2z"/></svg>';
    const active = columnFilters.get(col.id);
    if (active) {
      btn.classList.add("is-active");
      const badge = element("span", String(active.size));
      badge.className = "col-filter-badge";
      btn.append(badge);
    }
    btn.onclick = (event) => {
      event.stopPropagation();
      if (!filterPopover.hidden && activeFilterCol === col.id) closeColumnFilter(true);
      else openColumnFilter(col.id, btn);
    };
    inner.append(title, btn);
    th.append(inner);
    return th;
  }));
  $("thead").replaceChildren(header);
  $("tbody").replaceChildren();

  for (const row of barangays) {
    const name = row["Barangay Name"];
    const hasMovement = movementNames.has(name);
    if (!matches(name, row["Barangay Email Address"], row["Name of Punong Barangay"])) continue;
    if (!rowMatchesColumnFilters(row, movementNames)) continue;
    const label = name && !/^\d+$/.test(name) ? name : (name || "Missing name") + " (review source)";
    const flags = [
      outreachBadge(row, "isMeeting", "Has meeting", flippedIndex),
      outreachBadge(row, "Email sent", "Emailed", flippedIndex),
      outreachBadge(row, "isTextSent", "Texted", flippedIndex),
      outreachBadge(row, "isreplied", "Replied by text", flippedIndex)
    ];
    const rosterRow = addRow([row["No."], label, row["Barangay Email Address"],
      row["Official Barangay Landline or Barangay CP Number"] || "—",
      row["Name of Punong Barangay"], row["Official Contact Number of Punong Barangay"] || "—",
      flags[0], hasMovement ? "Yes" : "No", ...flags.slice(1)]);
    if (selectionMode) {
      rosterRow.cells[1].replaceChildren(recipientChoice(row, label, contactRecipients(row)));
      continue;
    }
    const contactKeys = ["Barangay Email Address", "Official Barangay Landline or Barangay CP Number",
      "Name of Punong Barangay", "Official Contact Number of Punong Barangay"];
    contactKeys.forEach((key, index) => {
      const cell = rosterRow.cells[index + 2];
      enableContactEdit(cell, row, key, cell.dataset.label);
    });
    const disclosure = element("button", label);
    disclosure.type = "button";
    disclosure.className = "roster-disclosure";
    disclosure.setAttribute("aria-expanded", "false");
    const desktopName = element("span", label);
    desktopName.className = "roster-desktop-name";
    rosterRow.cells[1].replaceChildren(desktopName, disclosure);
    disclosure.onclick = () => {
      disclosure.setAttribute("aria-expanded", rosterRow.classList.toggle("roster-expanded"));
    };
    rosterRow.onclick = (event) => {
      if (compactMeetings.matches && !event.target.closest("button, a")) disclosure.click();
    };
    flags.find((badge) => badge.classList.contains("flipped"))?.focus({ preventScroll: true });
  }
  if (selectionMode) {
    $("#email-select-all").disabled = !document.querySelector(".meeting-email-choice input");
    updateMeetingSelection();
  }
  const activeCount = columnFilters.size;
  const shownCount = $("tbody").rows.length;
  $("#roster-count").textContent = `Showing ${shownCount} of ${barangays.length} barangays`;
  $("#clear-all-filters").disabled = activeCount === 0 && !query;
  const mobileFilters = $("#mobile-filters");
  mobileFilters.textContent = activeCount ? `Filters (${activeCount})` : "Filters";
  mobileFilters.setAttribute("aria-pressed", String(activeCount > 0));
  $("#message").textContent = shownCount ? "" : "No matching records.";
}

function switchView(next) {
  closeColumnFilter(false);
  setMeetingSelection("");
  $("#day-card").hidePopover();
  $("#filter").hidden = next !== "meetings";
  $("#meeting-day").hidden = next !== "meetings";
  $("#meeting-date-filter").hidden = next !== "meetings";
  view = next;
  for (const tab of tabs) {
    const button = $("#" + tab);
    button.setAttribute("aria-selected", tab === view);
    button.tabIndex = tab === view ? 0 : -1;
  }
  const dashboard = view === "dashboard";
  $("#dashboard-sync-row").hidden = !dashboard;
  $("#export-text").hidden = dashboard;
  $("#export-csv").hidden = dashboard;
  $("#export-as").open = false;
  $("#dashboard-panel").hidden = !dashboard;
  $("#outreach-panel").hidden = dashboard;
  $(".toolbar").hidden = dashboard;
  if (!dashboard) {
    $("#outreach-panel").setAttribute("aria-labelledby", view);
    if (view === "meetings") {
      fillSelect($("#filter"), meetingFilters.map((label, index) => [index ? label : "", label]));
    } else {
      $("#filter").value = "";
    }
  }
  render();
  if (dashboard) refreshDashboard();
}

for (const tab of tabs) {
  $("#" + tab).onclick = () => {
    if (tab !== view) switchView(tab);
  };
}
$(".tabs").onkeydown = (event) => {
  let next;
  if (event.key === "Home") next = "meetings";
  if (event.key === "End") next = "dashboard";
  const previousKey = sidebarTabs.matches ? "ArrowUp" : "ArrowLeft";
  const nextKey = sidebarTabs.matches ? "ArrowDown" : "ArrowRight";
  if (event.key === previousKey || event.key === nextKey) {
    const offset = event.key === previousKey ? -1 : 1;
    next = tabs[(tabs.indexOf(view) + offset + tabs.length) % tabs.length];
  }
  if (!next) return;
  event.preventDefault();
  if (next !== view) switchView(next);
  $("#" + next).focus();
};
function applyFilters() {
  meetingSelection.clear();
  render();
}
$("#search").oninput = applyFilters;
$("#filter").onchange = applyFilters;
$("#meeting-day").onchange = applyFilters;
$("#meeting-date").oninput = applyFilters;
$("#clear-all-filters").onclick = () => {
  columnFilters.clear();
  $("#search").value = "";
  meetingSelection.clear();
  closeColumnFilter(false);
  render();
};
$("#mobile-filters").onclick = (event) => {
  event.stopPropagation();
  if (!filterPopover.hidden && activeFilterCol === "__all__") closeColumnFilter(true);
  else openMobileColumnFilters($("#mobile-filters"));
};
$("#add").onclick = () => editMeeting();
for (const [mode, selector] of [["email", "#email-selection"], ["text", "#export-text"], ["csv", "#export-csv"]]) {
  $(selector).onclick = () => {
    if (view === "dashboard") return;
    $("#export-as").open = false;
    setMeetingSelection(selectionMode === mode ? "" : mode);
    render();
  };
}
$("#email-select-all").onclick = () => {
  for (const checkbox of document.querySelectorAll(".meeting-email-choice input:not(:checked)")) {
    checkbox.click();
  }
};
$("#email-cancel").onclick = () => {
  const button = selectionMode === "email" ? $("#email-selection") : $("#export-as summary");
  setMeetingSelection("");
  render();
  button.focus();
};
$("#email-confirm").onclick = () => {
  if (!meetingSelection.size) return;
  if (selectionMode === "csv") {
    exportSelectedCsv();
    return;
  }
  if (selectionMode === "text") {
    openTextExport();
    return;
  }
  const rows = [...selectedMessageRows()].map(([meeting, addresses]) => ({ meeting, addresses }));
  const draft = meetingDraft(rows, manilaDate.format(new Date()), meetingMinutes, view === "barangays");
  $("#email-draft-title").textContent = view === "barangays" ? "Barangay email draft" : "Meeting email draft";
  $("#draft-bcc").value = draft.bcc;
  $("#draft-message").value = draft.message;
  $("#draft-status").textContent = "";
  $("#email-draft").showModal();
};
for (const [button, field, label] of [
  ["#copy-bcc", "#draft-bcc", "BCC addresses"],
  ["#copy-message", "#draft-message", "Message"]
]) {
  $(button).onclick = async () => {
    try {
      await navigator.clipboard.writeText($(field).value);
      $("#draft-status").textContent = label + " copied.";
    } catch {
      $(field).select();
      $("#draft-status").textContent = "Clipboard unavailable. Copy the selected text manually.";
    }
  };
}
$("#cancel").onclick = () => editor.close();
$("#import").onclick = () => {
  openEditor("Import tracker CSV", async (values) => {
    const selected = Object.entries(values).filter(([, file]) => file.name);
    if (!selected.length) throw new Error("Choose at least one CSV.");
    if (selected.some(([, file]) => file.size > 500_000)) throw new Error("Each CSV must be under 500 KB.");
    const files = await Promise.all(selected.map(async ([key, file]) => [key, await file.text()]));
    state = await post("/api/import", Object.fromEntries(files));
    $("#snapshot-message").textContent = "Import complete. Previous version saved to " + state.backup;
    switchView(view);
  }, "Confirm import");
  $("#fields").append(element("p", "Choose one or both CSVs from a current tracker export. Each selected file replaces its corresponding table. A backup is saved first."));
  field("contacts", "Barangay status CSV", "", null, "file");
  field("meetings", "Meetings CSV", "", null, "file");
};
$("#snapshot").onclick = () => {
  $("#export-as").open = false;
  openEditor("Export all tracker data", async (values) => {
    const filenames = Object.fromEntries(Object.entries(values).map(([key, value]) => {
      const name = value.trim();
      if (!name) throw new Error("Enter a name for each CSV.");
      return [key, /\.csv$/i.test(name) ? name : name + ".csv"];
    }));
    const response = await fetch("/api/snapshot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(filenames)
    });
    const data = await saveResponse(response);
    $("#snapshot-message").textContent = "Saved both CSVs to " + data.folder;
  }, "Confirm save");
  $("#fields").append(element("p", "Both files will be saved in a new version folder under output."));
  field("contacts_name", "Barangay status filename", "barangay-status.csv");
  field("meetings_name", "Meetings filename", "meetings.csv");
  form.elements.contacts_name.focus();
};
editor.addEventListener("cancel", (event) => {
  if ($("#cancel").disabled) event.preventDefault();
});
fetch("/api/state").then((response) => {
  if (!response.ok) throw new Error("Could not load the local CSV files.");
  return response.json();
}).then((data) => {
  state = data;
  switchView("meetings");
}).catch((error) => { $("#message").textContent = error.message; });
