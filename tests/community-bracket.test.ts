import { test } from "node:test";
import assert from "node:assert/strict";
import { bracket } from "../src/app/(public)/comunidad/bracket";

test("Las llaves admiten de 2 a 64 jugadores, con pases directos solo en la primera ronda", () => {
  for (let n = 2; n <= 64; n++) {
    const entries = Array.from({ length: n }, (_, i) => ({
      gamerId: String(i),
      joinedAt: new Date(i),
    }));
    const winners: string[] = [];
    let games = 0;
    const initial = bracket(entries, winners);
    assert.deepEqual(initial, bracket([...entries].reverse(), winners));
    assert.equal(
      initial[0].filter((p) => p.bye).length,
      initial[0].length * 2 - n,
    );
    for (let i = 0; i < initial.length; i++) {
      for (const pair of bracket(entries, winners)[i]) {
        if (pair.bye) {
          assert.equal(i, 0);
          continue;
        }
        assert.ok(pair.left && pair.right);
        assert.equal(pair.winner, undefined);
        winners[pair.index] = pair.left;
        games++;
      }
    }
    assert.equal(games, n - 1);
    assert.equal(bracket(entries, winners).at(-1)?.[0].winner, "0");
  }
});
