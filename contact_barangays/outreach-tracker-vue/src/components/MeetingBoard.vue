<script setup>
import { ref } from 'vue';
import MeetingCard from './MeetingCard.vue';

const props = defineProps({
  lanes: { type: Array, required: true },
  selectionMode: { type: String, default: '' },
  selectedIds: { type: Set, default: () => new Set() },
  recipientsFor: { type: Function, default: () => [] },
});

const emit = defineEmits(['edit', 'remove', 'move', 'create', 'toggle']);
const dragging = ref(null);

function startDrag(meeting, event) {
  if (props.selectionMode) {
    event.preventDefault();
    return;
  }
  dragging.value = meeting;
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('text/plain', String(meeting.id));
}

function dropOn(status) {
  if (dragging.value) emit('move', dragging.value, status);
  dragging.value = null;
}
</script>

<template>
  <div class="board">
    <section
      v-for="lane in props.lanes"
      :key="lane.status"
      class="lane"
      :class="`lane--${lane.status.toLowerCase().replaceAll(' ', '-')}`"
      @dragover.prevent
      @drop="dropOn(lane.status)"
    >
      <header class="lane-head">
        <h2>{{ lane.status }}</h2>
        <span>{{ lane.meetings.length }}</span>
      </header>

      <div class="lane-list">
        <MeetingCard
          v-for="meeting in lane.meetings"
          :key="meeting.id"
          :meeting="meeting"
          :selecting="Boolean(props.selectionMode)"
          :checked="props.selectedIds.has(meeting.id)"
          :recipients="props.recipientsFor(meeting)"
          @edit="emit('edit', $event)"
          @remove="emit('remove', $event)"
          @move="(item, status) => emit('move', item, status)"
          @toggle="emit('toggle', $event)"
          @dragstart="startDrag"
        />
      </div>

      <button
        v-if="!props.selectionMode"
        class="add-in-lane"
        type="button"
        @click="emit('create', lane.status)"
      >
        + Add to {{ lane.status }}
      </button>
    </section>
  </div>
</template>
