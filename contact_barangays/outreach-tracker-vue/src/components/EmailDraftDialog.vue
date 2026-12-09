<script setup>
import { ref, watch } from 'vue';

const props = defineProps({
  open: { type: Boolean, default: false },
  bcc: { type: String, default: '' },
  message: { type: String, default: '' },
});
const emit = defineEmits(['close']);

const bccText = ref('');
const messageText = ref('');
const status = ref('');

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    bccText.value = props.bcc;
    messageText.value = props.message;
    status.value = '';
  },
);

async function copy(field, label) {
  try {
    await navigator.clipboard.writeText(field.value);
    status.value = `${label} copied.`;
  } catch {
    status.value = 'Clipboard unavailable. Select the text and copy it manually.';
  }
}
</script>

<template>
  <div v-if="props.open" class="dialog-backdrop" @click.self="emit('close')">
    <section class="dialog email-draft" role="dialog" aria-modal="true" aria-labelledby="email-draft-title">
      <header>
        <div>
          <p class="eyebrow">Email draft</p>
          <h2 id="email-draft-title">Meeting email draft</h2>
        </div>
        <button class="icon-button" type="button" aria-label="Close" @click="emit('close')">×</button>
      </header>

      <label>
        <span>BCC</span>
        <textarea v-model="bccText" rows="2" readonly></textarea>
      </label>
      <label>
        <span>Message</span>
        <textarea v-model="messageText" rows="16"></textarea>
      </label>

      <p class="notice" role="status">{{ status }}</p>

      <footer>
        <button class="secondary" type="button" @click="emit('close')">Close</button>
        <button class="secondary" type="button" @click="copy(bccText, 'BCC addresses')">Copy BCC</button>
        <button class="primary" type="button" @click="copy(messageText, 'Message')">Copy message</button>
      </footer>
    </section>
  </div>
</template>
