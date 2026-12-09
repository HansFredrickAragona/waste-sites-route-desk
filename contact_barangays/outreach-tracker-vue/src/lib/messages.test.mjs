import assert from 'node:assert/strict';
import { meetingDraft, recipientAddresses, todayInManila } from './messages.js';

const addresses = recipientAddresses('one@example.com / two@example.com\nONE@example.com');
assert.deepEqual([...addresses], ['one@example.com', 'two@example.com']);
assert.deepEqual([...recipientAddresses('N/A')], []);

const date = '2026-11-20';
const early = { barangay_name: 'Rock Quarry, Upper', meeting_time: '9:00 AM', meeting_date: date, status: 'Scheduled' };
const late = { barangay_name: 'San Vicente', meeting_time: '', meeting_date: date, status: 'Scheduled' };
const rows = [
  { meeting: late, addresses: ['ONE@example.com'] },
  { meeting: early, addresses },
];

const draft = meetingDraft(rows, date);
assert.equal(draft.bcc, 'one@example.com, two@example.com');
assert.match(draft.message, /online meeting today/);
assert.match(draft.message, /November 20, 2026/);
assert.match(draft.message, /Rock Quarry, Upper \| 2026-11-20 \| Friday \| 9:00 AM\nSan Vicente \| 2026-11-20 \| Friday \| Time pending/);
assert.match(meetingDraft(rows, '2026-11-19').message, /on November 20, 2026/);

const later = { ...early, meeting_date: '2026-11-21' };
const complete = { ...early, status: 'Complete' };
const notSet = { barangay_name: 'Atok Trail', status: 'Not set', meeting_date: '', meeting_time: '' };
for (const meeting of [complete, notSet, later]) {
  const built = meetingDraft([...rows, { meeting, addresses: ['THREE@example.com'] }], date);
  assert.match(built.bcc, /three@example\.com/);
  assert.match(built.message, /scheduled online meeting/);
  assert.match(built.message, /Google Meet/);
  assert.ok(built.message.includes(meeting.barangay_name));
}

const mixedDates = meetingDraft([...rows, { meeting: later, addresses: ['THREE@example.com'] }], date);
assert.match(mixedDates.message, /on the scheduled dates below/);
assert.match(mixedDates.message, /November 20, 2026, November 21, 2026/);
assert.match(mixedDates.message, /Rock Quarry, Upper \| 2026-11-20 \| Friday \| 9:00 AM/);
assert.match(mixedDates.message, /San Vicente \| 2026-11-20 \| Friday \| Time pending/);
assert.match(mixedDates.message, /Rock Quarry, Upper \| 2026-11-21 \| Saturday \| 9:00 AM/);

const outreach = meetingDraft(rows, date, true);
assert.doesNotMatch(outreach.message, /scheduled online meeting|Google Meet/);

assert.match(meetingDraft([{ meeting: notSet, addresses: [] }], '2026-11-20').message, /Atok Trail \| Date pending/);
assert.match(todayInManila(new Date('2026-12-08T04:00:00Z')), /^2026-12-08$/);

console.log('messages: recipient parsing, fixed reminder, multi-date, and general greeting OK');
