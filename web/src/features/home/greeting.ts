/** Morning before 12:00, afternoon before 18:00, evening after, in Turkey's time. */
export function greetingKey(
  now: Date,
  timeZone = "Europe/Istanbul",
): "morning" | "afternoon" | "evening" {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone }).format(now),
  );
  if (hour >= 5 && hour < 12) {
    return "morning";
  }
  return hour >= 12 && hour < 18 ? "afternoon" : "evening";
}
