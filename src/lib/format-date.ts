const episodeDate = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jerusalem" });

export function toDateString(value?: Date | null) {
  if (!value || Number.isNaN(value.getTime())) return undefined;
  return episodeDate.format(value);
}
