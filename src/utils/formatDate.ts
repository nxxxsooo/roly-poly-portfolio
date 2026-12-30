const absolute = new Intl.DateTimeFormat("en", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

export function formatDate(value: string, withRelative = false) {
  const when = new Date(value.includes("T") ? value : value + "T00:00:00");
  const label = absolute.format(when);
  if (!withRelative) return label;
  const days = Math.round((when.getTime() - Date.now()) / 86_400_000);
  return label + " (" + relative.format(days, "day") + ")";
}
