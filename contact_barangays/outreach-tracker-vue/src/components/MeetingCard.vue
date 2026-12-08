<script setup>
const props = defineProps({
  meeting: { type: Object, required: true },
});
const emit = defineEmits(['edit', 'remove', 'move', 'dragstart']);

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
    draggable="true"
    @dragstart="emit('dragstart', props.meeting, $event)"
  >
    <div class="card-top">
      <h3>{{ props.meeting.barangay_name }}</h3>
      <button class="icon-button" type="button" title="Edit" @click="emit('edit', props.meeting)">✎</button>
    </div>
    <p class="meeting-when">
      <strong>{{ formattedDate(props.meeting.meeting_date) }}</strong>
      <span v-if="weekday(props.meeting.meeting_date)">{{ weekday(props.meeting.meeting_date) }}</span>
      <span v-if="props.meeting.meeting_time">· {{ props.meeting.meeting_time }}</span>
    </p>
    <p v-if="props.meeting.remark" class="meeting-remark">{{ props.meeting.remark }}</p>

    <div class="card-actions">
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
