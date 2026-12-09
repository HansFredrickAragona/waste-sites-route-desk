<script setup>
const props = defineProps({
  meeting: { type: Object, required: true },
  selecting: { type: Boolean, default: false },
  checked: { type: Boolean, default: false },
  recipients: { type: Array, default: () => [] },
});
const emit = defineEmits(['edit', 'remove', 'move', 'dragstart', 'toggle']);

const dateFormat = new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
const weekdayFormat = new Intl.DateTimeFormat('en-PH', { weekday: 'short' });

function formattedDate(value) {
  if (!value) return 'No date';
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : dateFormat.format(date);
}

function weekday(value) {
  if (!value) return '';
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? '' : weekdayFormat.format(date);
}
</script>

<template>
  <article
    class="meeting-card"
    :class="{ selecting: props.selecting, selectable: props.selecting && props.recipients.length }"
    :draggable="!props.selecting"
    @dragstart="emit('dragstart', props.meeting, $event)"
  >
    <template v-if="props.selecting">
      <label v-if="props.recipients.length" class="meeting-select">
        <input
          type="checkbox"
          :checked="props.checked"
          @change="emit('toggle', props.meeting)"
        />
        <span>{{ props.meeting.barangay_name }}</span>
      </label>
      <p v-else class="meeting-select missing">
        <span>{{ props.meeting.barangay_name }}</span>
        <small>No email on file</small>
      </p>
    </template>

    <template v-else>
      <div class="card-top">
        <h3>{{ props.meeting.barangay_name }}</h3>
        <button class="icon-button" type="button" title="Edit" @click="emit('edit', props.meeting)">✎</button>
      </div>
    </template>

    <p class="meeting-when">
      <strong>{{ formattedDate(props.meeting.meeting_date) }}</strong>
      <span v-if="weekday(props.meeting.meeting_date)">{{ weekday(props.meeting.meeting_date) }}</span>
      <span v-if="props.meeting.meeting_time">· {{ props.meeting.meeting_time }}</span>
    </p>
    <p v-if="props.meeting.remark" class="meeting-remark">{{ props.meeting.remark }}</p>

    <div v-if="!props.selecting" class="card-actions">
      <select
        :value="props.meeting.status"
        aria-label="Change status"
        @change="emit('move', props.meeting, $event.target.value)"
      >
        <option value="Scheduled">Scheduled</option>
        <option value="Complete">Complete</option>
        <option value="Not set">Not set</option>
      </select>
      <button class="danger" type="button" @click="emit('remove', props.meeting)">Delete</button>
    </div>
  </article>
</template>
