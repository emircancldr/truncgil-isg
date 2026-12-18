/** "17 Ara 2026 22:27": dates as the web panel writes them. */
export function dateTime(iso: string | undefined): string {
  return iso
    ? new Date(iso).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" })
    : "";
}
