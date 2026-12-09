// Shared, framework-free helpers for meeting email drafts.
// Mirrors the vanilla tracker's meetingDraft so both apps produce the same text.

export const MEETING_LINK = 'https://meet.google.com/air-rukd-nkw';
export const ADVISORY_LINK =
  'https://drive.google.com/file/d/1NRSkWMvUub-ugthszr2gXZI9903xFIa1/view?usp=sharing';

const dateLabel = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' });
const dayLabel = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' });
const manilaDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Manila', dateStyle: 'short' });

export function todayInManila(now = new Date()) {
  return manilaDate.format(now);
}

export function meetingMinutes(meeting) {
  const time = (meeting.meeting_time || meeting.Time || '').match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!time) return 1440;
  const hours = (Number(time[1]) % 12) + (time[3].toUpperCase() === 'PM' ? 12 : 0);
  return hours * 60 + Number(time[2]);
}

export function recipientAddresses(value) {
  const addresses = String(value ?? '').match(/[\w.!#$%&'*+/=?^`{|}~-]+@[\w-]+(?:\.[\w-]+)+/g) ?? [];
  return [...new Set(addresses.map((address) => address.toLowerCase()))];
}

function meetingDate(meeting) {
  return meeting.meeting_date ?? meeting['Meeting date'] ?? '';
}

function barangayName(meeting) {
  return meeting.barangay_name ?? meeting.Barangay ?? '';
}

function meetingTime(meeting) {
  return meeting.meeting_time ?? meeting.Time ?? '';
}

/**
 * Build a meeting email draft.
 * rows: [{ meeting, addresses: string[] }]
 * general: true for the Barangays outreach greeting (no meeting details).
 */
export function meetingDraft(rows, today = todayInManila(), general = false) {
  const ordered = [...rows].sort((a, b) => {
    const dateOrder = meetingDate(a.meeting).localeCompare(meetingDate(b.meeting));
    return dateOrder || meetingMinutes(a.meeting) - meetingMinutes(b.meeting);
  });
  const bcc = [...new Set(ordered.flatMap(({ addresses }) =>
    addresses.map((address) => address.toLowerCase())))].join(', ');

  if (general) {
    return {
      bcc,
      message: 'Good morning po!\n\n\n\nMaraming salamat po!\n\nHans Aragona\nCity Mayor’s Office',
    };
  }

  const dates = [...new Set(ordered
    .map(({ meeting }) => meetingDate(meeting))
    .filter((value) => Number.isFinite(Date.parse(value))))];
  const formattedDates = dates.map((value) => dateLabel.format(Date.parse(value)));
  const singleDate = dates.length === 1;
  const when = singleDate
    ? (dates[0] === today ? 'today' : `on ${formattedDates[0]}`)
    : 'on the scheduled dates below';
  const meetDate = singleDate
    ? ` sa ${formattedDates[0]}`
    : formattedDates.length ? ` sa mga petsang ${formattedDates.join(', ')}` : '';
  const schedule = ordered.map(({ meeting }) => {
    const date = meetingDate(meeting);
    const parsed = Date.parse(date);
    return [
      barangayName(meeting),
      date || 'Date pending',
      Number.isFinite(parsed) ? dayLabel.format(parsed) : '',
      meetingTime(meeting) || 'Time pending',
    ].join(' | ');
  }).join('\n');

  const message = `Good morning po!

I would like to confirm whether you are available for your scheduled online meeting ${when}. If you are unavailable, please let me know when you are available.

Via Google Meet po ang ating meeting tungkol sa site collection${meetDate}.

Join the meeting on Google Meet: ${MEETING_LINK}

For your reference, here’s the meeting advisory: ${ADVISORY_LINK}

Here is the schedule for the selected barangays:

Barangay | Meeting date | Day | Time
${schedule}

Maraming salamat po!

Hans Aragona
City Mayor’s Office`;
  return { bcc, message };
}
