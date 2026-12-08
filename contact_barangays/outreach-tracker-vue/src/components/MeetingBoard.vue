<script setup>
import { ref } from 'vue';
import MeetingCard from './MeetingCard.vue';

const props = defineProps({
  lanes: { type: Array, required: true },
});

const emit = defineEmits(['edit', 'remove', 'move', 'create']);
const dragging = ref(null);

function startDrag(meeting, event) {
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
          @edit="emit('edit', $event)"
          @remove="emit('remove', $event)"
          @move="(item, status) => emit('move', item, status)"
          @dragstart="startDrag"
        />
      </div>

      <button class="add-in-lane" type="button" @click="emit('create', lane.status)">
        + Add to {{ lane.status }}
      </button>
    </section>
  </div>
</template>
