<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import EmailDraftDialog from './components/EmailDraftDialog.vue';
import MeetingBoard from './components/MeetingBoard.vue';
import MeetingDialog from './components/MeetingDialog.vue';
import { api } from './api.js';
import { meetingDraft, recipientAddresses, todayInManila } from './lib/messages.js';

const statuses = ['Scheduled', 'Complete', 'Not set'];
const meetings = ref([]);
const barangays = ref([]);
const loading = ref(true);
const error = ref('');
const search = ref('');
const statusFilter = ref('all');
const dialogOpen = ref(false);
const editing = ref(null);
const dialogStatus = ref('Not set');
const saving = ref(false);

const selectionMode = ref('');
const selected = ref(new Map());
const emailOpen = ref(false);
const emailBcc = ref('');
const emailMessage = ref('');

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const state = await api.state();
    meetings.value = state.meetings;
    barangays.value = state.barangays;
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
}

onMounted(load);

const filtered = computed(() => {
  const term = search.value.trim().toLowerCase();
  return meetings.value.filter((meeting) => {
    const statusMatch = statusFilter.value === 'all' || meeting.status === statusFilter.value;
    const text = [meeting.barangay_name, meeting.remark, meeting.meeting_date, meeting.meeting_time].join(' ').toLowerCase();
    return statusMatch && (!term || text.includes(term));
  });
});

const lanes = computed(() => statuses.map((status) => ({
  status,
  meetings: filtered.value.filter((meeting) => meeting.status === status),
})));

const counts = computed(() => {
  const result = { total: meetings.value.length, Scheduled: 0, Complete: 0, 'Not set': 0 };
  for (const meeting of meetings.value) result[meeting.status] += 1;
  return result;
});

const barangayByName = computed(() => new Map(barangays.value.map((barangay) => [barangay.name, barangay])));
const selectedIds = computed(() => new Set(selected.value.keys()));

function recipientsFor(meeting) {
  const barangay = barangayByName.value.get(meeting.barangay_name);
  return recipientAddresses(barangay?.email);
}

function startSelection(mode = 'email') {
  selectionMode.value = mode;
  selected.value = new Map();
  error.value = '';
}

function toggleMeeting(meeting) {
  const next = new Map(selected.value);
  if (next.has(meeting.id)) next.delete(meeting.id);
  else next.set(meeting.id, { meeting, addresses: recipientsFor(meeting) });
  selected.value = next;
}

function selectAllShown() {
  const next = new Map(selected.value);
  for (const meeting of filtered.value) {
    const addresses = recipientsFor(meeting);
    if (addresses.length) next.set(meeting.id, { meeting, addresses });
  }
  selected.value = next;
}

function cancelSelection() {
  selectionMode.value = '';
  selected.value = new Map();
}

function confirmSelection() {
  if (!selected.value.size) return;
  const draft = meetingDraft([...selected.value.values()], todayInManila());
  emailBcc.value = draft.bcc;
  emailMessage.value = draft.message;
  emailOpen.value = true;
}

watch([search, statusFilter], () => {
  if (selectionMode.value) cancelSelection();
});

function openCreate(status = 'Not set') {
  editing.value = null;
  dialogStatus.value = status;
  dialogOpen.value = true;
}

function openEdit(meeting) {
  editing.value = { ...meeting };
  dialogStatus.value = meeting.status;
  dialogOpen.value = true;
}

function replaceMeeting(meeting) {
  const index = meetings.value.findIndex((item) => item.id === meeting.id);
  if (index >= 0) meetings.value[index] = meeting;
  else meetings.value.unshift(meeting);
}

async function saveMeeting(payload) {
  saving.value = true;
  error.value = '';
  try {
    if (editing.value) {
      const result = await api.update(editing.value.id, { ...payload, version: editing.value.version });
      replaceMeeting(result.meeting);
    } else {
      const result = await api.create(payload);
      replaceMeeting(result.meeting);
    }
    dialogOpen.value = false;
  } catch (err) {
    error.value = err.message;
  } finally {
    saving.value = false;
  }
}

async function removeMeeting(meeting) {
  if (!window.confirm(`Delete the meeting for ${meeting.barangay_name}?`)) return;
  try {
    await api.remove(meeting.id, meeting.version);
    meetings.value = meetings.value.filter((item) => item.id !== meeting.id);
  } catch (err) {
    error.value = err.message;
  }
}

async function moveMeeting(meeting, status) {
  if (meeting.status === status) return;
  if (!meeting.meeting_date && status !== 'Not set') {
    editing.value = { ...meeting, status };
    dialogStatus.value = status;
    dialogOpen.value = true;
    return;
  }
  try {
    const result = await api.update(meeting.id, { ...meeting, status });
    replaceMeeting(result.meeting);
  } catch (err) {
    error.value = err.message;
  }
}
</script>

<template>
  <div class="app-shell">
    <header class="app-header">
      <div>
        <p class="eyebrow">Baguio City · Local workspace</p>
        <h1>Barangay Outreach Tracker</h1>
        <p class="subtitle">Meetings migration · Vue + PHP + SQLite</p>
      </div>
      <button v-if="!selectionMode" class="primary" type="button" @click="openCreate()">+ Add meeting</button>
    </header>

    <section class="stats" aria-label="Meeting totals">
      <article><span>Total</span><strong>{{ counts.total }}</strong></article>
      <article class="scheduled"><span>Scheduled</span><strong>{{ counts.Scheduled }}</strong></article>
      <article class="complete"><span>Complete</span><strong>{{ counts.Complete }}</strong></article>
      <article class="not-set"><span>Not set</span><strong>{{ counts['Not set'] }}</strong></article>
    </section>

    <section class="toolbar">
      <label class="search">
        <span class="sr-only">Search meetings</span>
        <input v-model="search" type="search" placeholder="Search barangay, remark, date…" />
      </label>
      <label>
        <span class="sr-only">Filter by status</span>
        <select v-model="statusFilter">
          <option value="all">All statuses</option>
          <option v-for="status in statuses" :key="status" :value="status">{{ status }}</option>
        </select>
      </label>
      <span class="result-count">{{ filtered.length }} shown</span>
      <div class="toolbar-actions">
        <button v-if="!selectionMode" class="secondary" type="button" @click="startSelection('email')">
          Email draft
        </button>
        <template v-else>
          <button class="secondary" type="button" @click="cancelSelection">Cancel</button>
          <button class="primary" type="button" :disabled="!selected.size" @click="confirmSelection">
            Confirm
          </button>
        </template>
      </div>
    </section>

    <p v-if="selectionMode" class="selection-status" role="status">
      Email draft · {{ selected.size }} selected
      <button class="link-button" type="button" @click="selectAllShown">Select all shown</button>
    </p>

    <p v-if="error" class="notice error" role="alert">{{ error }}</p>
    <p v-if="loading" class="notice">Loading meetings…</p>

    <MeetingBoard
      v-else
      :lanes="lanes"
      :selection-mode="selectionMode"
      :selected-ids="selectedIds"
      :recipients-for="recipientsFor"
      @edit="openEdit"
      @remove="removeMeeting"
      @move="moveMeeting"
      @create="openCreate"
      @toggle="toggleMeeting"
    />

    <MeetingDialog
      :open="dialogOpen"
      :meeting="editing"
      :barangays="barangays"
      :initial-status="dialogStatus"
      :saving="saving"
      @close="dialogOpen = false"
      @save="saveMeeting"
    />

    <EmailDraftDialog
      :open="emailOpen"
      :bcc="emailBcc"
      :message="emailMessage"
      @close="emailOpen = false"
    />
  </div>
</template>
