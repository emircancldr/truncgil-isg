import { tr } from "@/messages/tr";

/** "17 Ara 2026 22:27": dates as the web panel writes them. */
export function dateTime(iso: string | undefined): string {
  return iso
    ? new Date(iso).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" })
    : "";
}

/** "5 dk önce" up to a week, the date after that. */
export function timeAgo(iso: string | undefined, now = Date.now()): string {
  if (!iso) {
    return "";
  }
  const t = tr.notifications.ago;
  const minutes = Math.floor((now - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return t.now;
  if (minutes < 60) return t.minutes(minutes);
  if (minutes < 24 * 60) return t.hours(Math.floor(minutes / 60));
  if (minutes < 7 * 24 * 60) return t.days(Math.floor(minutes / (24 * 60)));
  return dateTime(iso);
}
