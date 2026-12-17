import { test } from "node:test";
import assert from "node:assert/strict";
import { stats, level, since } from "../src/app/(public)/comunidad/stats";

test("El resultado se refleja desde la perspectiva de cada rival", () => {
  const games = [
    { homeId: "a", awayId: "b", home: 3, away: 0, date: 2, offender: "b" },
    { homeId: "b", awayId: "a", home: 1, away: 1, date: 1, offender: null },
  ];
  const a = stats("a", games),
    b = stats("b", games);
  assert.deepEqual(
    [a.points, a.gf, a.ga, a.streak, a.xp, a.rate],
    [4, 4, 1, 1, 80, 50],
  );
  assert.deepEqual([b.points, b.penalties, b.streak, b.xp], [0, 1, 0, 10]);
  assert.equal(stats("c", games).played, 0);
});
test("Las ventanas semanales y mensuales usan la hora de Paraguay", () => {
  const now = new Date("2026-12-16T15:00Z");
  assert.equal(since("week", now), Date.parse("2026-12-14T03:00Z"));
  assert.equal(since("month", now), Date.parse("2026-12-01T03:00Z"));
  assert.equal(since("total", now), 0);
});
test("El último nivel es Leyenda y el progreso se detiene en 50", () => {
  assert.deepEqual(
    [0, 500, 1000, 2000, 3000, 4000].map((n) => level(n).name),
    ["Bronce", "Plata", "Oro", "Platino", "Diamante", "Leyenda"],
  );
  assert.equal(level(8000).n, 50);
});
