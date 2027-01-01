import { ScheduleItem, TimeSlot } from "./types";

const SLOT_CLOCK: Record<TimeSlot, { hour: number; minute: number; label: string }> = {
  morning: { hour: 7, minute: 30, label: "Morning" },
  midday: { hour: 12, minute: 30, label: "Midday" },
  evening: { hour: 18, minute: 30, label: "Evening" },
  bedtime: { hour: 21, minute: 30, label: "Bedtime" },
};

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function escapeIcs(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

function formatLocalDateTime(date: Date, hour: number, minute: number): string {
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}T${pad(hour)}${pad(minute)}00`;
}

/**
 * Generates an RFC-5545 .ics calendar file with daily repeating medication alarms.
 * Works 100% offline on iPhone, Android, Google Calendar, and Outlook with zero SMS costs.
 * @param durationDays Number of days to repeat (default 7). Pass null for ongoing daily reminders.
 */
export function buildMedicationIcs(
  schedule: ScheduleItem[],
  durationDays: number | null = 7
): string {
  const now = new Date();
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(
    now.getUTCHours()
  )}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;

  const rrule =
    typeof durationDays === "number" && durationDays > 0
      ? `RRULE:FREQ=DAILY;COUNT=${Math.round(durationDays)}`
      : "RRULE:FREQ=DAILY";

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ClearRx//Daily Medication Guide//EN",
    "CALSCALE:GREGORIAN",
    "X-WR-CALNAME:ClearRx Daily Pill Reminders",
  ];

  const order: TimeSlot[] = ["morning", "midday", "evening", "bedtime"];
  for (const slot of order) {
    const items = schedule.filter((s) => s.slot === slot);
    if (items.length === 0) continue;

    const clock = SLOT_CLOCK[slot];
    const start = formatLocalDateTime(now, clock.hour, clock.minute);
    const end = formatLocalDateTime(now, clock.hour, clock.minute + 15);
    const summary = `ClearRx ${clock.label}: ${items.map((i) => i.drugName).join(", ")}`;
    const details = items
      .map(
        (i) =>
          `${i.drugName} (${i.dose}) - ${i.simpleInstruction}${i.spacingNote ? " " + i.spacingNote : ""}${
            i.hasCriticalAlert ? " [ASK PHARMACIST FIRST]" : ""
          }`
      )
      .join("\n");

    lines.push(
      "BEGIN:VEVENT",
      `UID:clearrx-${slot}-${now.getTime()}@clearrx.local`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      rrule,
      `SUMMARY:${escapeIcs(summary)}`,
      `DESCRIPTION:${escapeIcs(details + "\n\nEducational guide only. Confirm with a licensed pharmacist.")}`,
      "BEGIN:VALARM",
      "TRIGGER:PT0M",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeIcs(summary)}`,
      "END:VALARM",
      "END:VEVENT"
    );
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function downloadMedicationIcs(
  schedule: ScheduleItem[],
  durationDays: number | null = 7
): void {
  if (typeof window === "undefined" || schedule.length === 0) return;
  const ics = buildMedicationIcs(schedule, durationDays);
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download =
    typeof durationDays === "number" && durationDays > 0
      ? `clearrx-alarms-${durationDays}d.ics`
      : "clearrx-daily-alarms.ics";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
