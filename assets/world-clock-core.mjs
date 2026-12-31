export function isValidTimeZone(zone) {
  if (typeof zone !== "string" || !zone.trim()) return false;
  try { new Intl.DateTimeFormat("en", { timeZone: zone }).format(0); return true; }
  catch { return false; }
}
export function formatZoneTime(instant, zone, locale = undefined) {
  const date = instant instanceof Date ? instant : new Date(instant);
  if (!Number.isFinite(date.getTime()) || !isValidTimeZone(zone)) throw new RangeError("A valid instant and IANA time zone are required.");
  return new Intl.DateTimeFormat(locale, {
    timeZone: zone, weekday: "short", year: "numeric", month: "short",
    day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
    hourCycle: "h23", timeZoneName: "short"
  }).format(date);
}
export function formatZoneOffset(instant, zone) {
  const date = instant instanceof Date ? instant : new Date(instant);
  if (!Number.isFinite(date.getTime()) || !isValidTimeZone(zone)) throw new RangeError("A valid instant and IANA time zone are required.");
  const part = new Intl.DateTimeFormat("en", { timeZone: zone, timeZoneName: "longOffset" })
    .formatToParts(date).find(item => item.type === "timeZoneName");
  return part?.value?.replace("GMT", "UTC") || "UTC";
}
export function localInputToInstant(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const [datePart, timePart] = value.split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  const [hour, minute] = timePart.split(":").map(Number);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(hour, minute, 0, 0);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day || date.getHours() !== hour || date.getMinutes() !== minute) return null;
  return date;
}
