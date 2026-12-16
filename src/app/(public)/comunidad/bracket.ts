export const knockout = "Eliminación directa";
export const formats = [knockout, "Liga", "Libre"];
type Pair = {
  index: number;
  left?: string;
  right?: string;
  winner?: string;
  bye: boolean;
};

export function bracket(
  entries: { gamerId: string; joinedAt: Date }[],
  winners: string[],
) {
  const seeds = [...entries]
    .sort(
      (a, b) => +a.joinedAt - +b.joinedAt || a.gamerId.localeCompare(b.gamerId),
    )
    .map((e) => e.gamerId);
  const rounds: Pair[][] = [];
  if (seeds.length < 2) return rounds;
  const size = 2 ** Math.ceil(Math.log2(seeds.length));
  let slots: (string | undefined)[] = [];
  for (let i = 0; i < size / 2; i++) slots.push(seeds[i], seeds[size - i - 1]);
  let index = 0;
  while (slots.length > 1) {
    const pairs: Pair[] = [];
    for (let i = 0; i < slots.length; i += 2) {
      const left = slots[i],
        right = slots[i + 1];
      const bye = !rounds.length && !right;
      const winner = bye
        ? left
        : left && right && [left, right].includes(winners[index])
          ? winners[index]
          : undefined;
      pairs.push({ left, right, bye, winner, index: index++ });
    }
    rounds.push(pairs);
    slots = pairs.map((p) => p.winner);
  }
  return rounds;
}
