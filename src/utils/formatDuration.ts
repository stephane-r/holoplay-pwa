const formatUnit = (value: number, unit: "hour" | "minute", locale: string) =>
  new Intl.NumberFormat(locale, {
    style: "unit",
    unit,
    unitDisplay: "short",
  }).format(value);

// A rough duration in words ("1 h 5 min"), rounded up to the minute.
export const formatDuration = (seconds: number, locale: string) => {
  const total = Math.max(1, Math.ceil(seconds / 60));
  const hours = Math.floor(total / 60);
  const minutes = total % 60;

  return [
    hours ? formatUnit(hours, "hour", locale) : null,
    minutes ? formatUnit(minutes, "minute", locale) : null,
  ]
    .filter(Boolean)
    .join(" ");
};
