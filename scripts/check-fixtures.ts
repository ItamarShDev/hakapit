import { fetchGoalFixtures } from "../shared/goal-fixtures";

const key = process.env.GOAL_API_KEY;
if (!key) throw new Error("Set GOAL_API_KEY to compare Liverpool kickoffs");

const games = await fetchGoalFixtures(key);
const response = await fetch("https://twentyclubs.com/calendars/liverpool.ics");
if (!response.ok) throw new Error(`TwentyClubs HTTP ${response.status}`);

// Compare UTC slots so different spellings of the same club don't imply a time change.
const now = Date.now();
const goal = new Map<number, string>();
for (const game of games) {
  const time = Date.parse(game.utcDate);
  if (time >= now) goal.set(time, `${game.homeTeam.name} v ${game.awayTeam.name}`);
}

const calendar = new Map<number, string>();
const ics = (await response.text()).replace(/\r?\n[ \t]/g, "");
for (const event of ics.split("BEGIN:VEVENT").slice(1)) {
  if (event.includes("STATUS:CANCELLED")) continue;
  const start = /^DTSTART:(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/m.exec(event);
  if (!start) throw new Error("Expected a UTC DTSTART in TwentyClubs calendar");
  const [, year, month, day, hour, minute, second] = start;
  const time = Date.parse(`${year}-${month}-${day}T${hour}:${minute}:${second}Z`);
  if (time >= now) calendar.set(time, /^SUMMARY:(.+)$/m.exec(event)?.[1] ?? "Liverpool");
}

console.log(`Upcoming kickoffs: GOAL ${goal.size}, TwentyClubs ${calendar.size}`);
for (const [time, match] of goal) {
  if (!calendar.has(time)) console.log("GOAL only", new Date(time).toISOString(), match);
}
for (const [time, match] of calendar) {
  if (!goal.has(time)) console.log("TwentyClubs only", new Date(time).toISOString(), match);
}
