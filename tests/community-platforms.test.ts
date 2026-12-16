import test from "node:test";
import assert from "node:assert/strict";
import { canPlay, compatible, platforms } from "../src/app/(public)/comunidad/platforms";

test("eFootball admite juego cruzado en consolas y PC", () => {
  assert.ok(canPlay("Xbox", ["PlayStation"]));
  assert.ok(canPlay("PlayStation", ["PC"]));
  assert.ok(canPlay("PC", ["Android", "Xbox"]));
});

test("el grupo móvil admite iOS y Android y se separa de consola y PC", () => {
  assert.ok(canPlay("Android", ["iOS"]));
  assert.equal(canPlay("Xbox", ["Android", "iOS"]), false);
  assert.equal(canPlay("iOS", ["PC"]), false);
  assert.deepEqual(compatible("desconocida"), []);
});

test("la compatibilidad es simétrica para filtros e invitaciones", () => {
  for (const a of platforms) {
    assert.ok(canPlay(a, [a]));
    for (const b of platforms) {
      assert.equal(canPlay(a, [b]), canPlay(b, [a]));
    }
  }
});
