<script setup>
import { reactive, ref, watch } from 'vue';

const props = defineProps({
  open: { type: Boolean, default: false },
  meeting: { type: Object, default: null },
  barangays: { type: Array, default: () => [] },
  initialStatus: { type: String, default: 'Not set' },
  saving: { type: Boolean, default: false },
});
const emit = defineEmits(['close', 'save']);
const formError = ref('');
const form = reactive({
  barangay_id: '',
  status: 'Not set',
  meeting_date: '',
  meeting_time: '',
  remark: '',
});

watch(
  [() => props.open, () => props.meeting],
  ([open]) => {
    if (!open) return;
    formError.value = '';
    const meeting = props.meeting;
    form.barangay_id = meeting?.barangay_id ?? '';
    form.status = meeting?.status ?? props.initialStatus;
    form.meeting_date = meeting?.meeting_date ?? '';
    form.meeting_time = meeting?.meeting_time ?? '';
    form.remark = meeting?.remark ?? '';
  },
  { immediate: true },
);

function submit() {
  if (!form.barangay_id) {
    formError.value = 'Select a barangay.';
    return;
  }
  emit('save', {
    barangay_id: Number(form.barangay_id),
    status: form.status,
    meeting_date: form.meeting_date,
    meeting_time: form.meeting_time,
    remark: form.remark,
  });
}
</script>

<template>
  <div v-if="props.open" class="dialog-backdrop" @click.self="emit('close')">
    <section class="dialog" role="dialog" aria-modal="true" aria-labelledby="meeting-dialog-title">
      <header>
        <div>
          <p class="eyebrow">{{ props.meeting ? 'Edit meeting' : 'New meeting' }}</p>
          <h2 id="meeting-dialog-title">{{ props.meeting ? 'Update meeting details' : 'Add a meeting' }}</h2>
        </div>
        <button class="icon-button" type="button" aria-label="Close" @click="emit('close')">×</button>
      </header>

      <form @submit.prevent="submit">
        <label>
          <span>Barangay</span>
          <select v-model="form.barangay_id" required>
            <option value="" disabled>Select barangay</option>
            <option v-for="barangay in props.barangays" :key="barangay.id" :value="barangay.id">
              {{ barangay.name }}
            </option>
          </select>
        </label>

        <div class="dialog-grid">
          <label>
            <span>Status</span>
            <select v-model="form.status">
              <option value="Scheduled">Scheduled</option>
              <option value="Complete">Complete</option>
              <option value="Not set">Not set</option>
            </select>
          </label>
          <label>
            <span>Date</span>
            <input v-model="form.meeting_date" type="date" />
          </label>
        </div>

        <label>
          <span>Time</span>
          <input v-model="form.meeting_time" type="text" placeholder="e.g. 3:00 PM" />
        </label>

        <label>
          <span>Remark</span>
          <textarea v-model="form.remark" rows="3" placeholder="Optional note"></textarea>
        </label>

        <p v-if="formError" class="notice error" role="alert">{{ formError }}</p>

        <footer>
          <button class="secondary" type="button" @click="emit('close')">Cancel</button>
          <button class="primary" type="submit" :disabled="props.saving">
            {{ props.saving ? 'Saving…' : 'Save meeting' }}
          </button>
        </footer>
      </form>
    </section>
  </div>
</template>
