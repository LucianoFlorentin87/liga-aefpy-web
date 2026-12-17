export type Game = {
  homeId: string;
  awayId: string;
  home: number;
  away: number;
  date: number;
  offender: string | null;
};
export const tiers = [
  "Bronce",
  "Plata",
  "Oro",
  "Platino",
  "Diamante",
  "Leyenda",
];
export function level(xp: number) {
  const n = Math.min(50, 1 + Math.floor(xp / 100));
  const tier = n <= 5 ? 0 : Math.floor((n - 1) / 10) + 1;
  return { n, tier, name: tiers[tier], progress: n === 50 ? 100 : xp % 100 };
}

export function since(period: string, time: Date) {
  if (period === "total") return 0;
  const local = new Date(+time - 3 * 3600000);
  local.setUTCHours(0, 0, 0, 0);
  if (period === "month") local.setUTCDate(1);
  else local.setUTCDate(local.getUTCDate() - ((local.getUTCDay() + 6) % 7));
  return +local + 3 * 3600000;
}

export function stats(id: string, games: Game[]) {
  let wins = 0,
    draws = 0,
    losses = 0,
    gf = 0,
    ga = 0,
    penalties = 0;
  const history = games
    .filter((g) => g.homeId === id || g.awayId === id)
    .sort((a, b) => b.date - a.date)
    .map((g) => {
      const host = id === g.homeId;
      const scored = host ? g.home : g.away,
        conceded = host ? g.away : g.home;
      gf += scored;
      ga += conceded;
      if (g.offender === id) penalties++;
      if (scored > conceded) wins++;
      else if (scored === conceded) draws++;
      else losses++;
      return {
        opponent: host ? g.awayId : g.homeId,
        scored,
        conceded,
        date: g.date,
        outcome: scored > conceded ? "G" : scored === conceded ? "E" : "P",
      };
    });
  const played = history.length;
  const points = wins * 3 + draws - penalties;
  const xp = Math.max(0, played * 20 + wins * 30 + draws * 10 - penalties * 40);
  const first = history.findIndex((g) => g.outcome !== "G");
  return {
    played,
    wins,
    draws,
    losses,
    gf,
    ga,
    points,
    penalties,
    xp,
    history,
    streak: first < 0 ? played : first,
    rate: played ? Math.round((wins * 100) / played) : 0,
  };
}
