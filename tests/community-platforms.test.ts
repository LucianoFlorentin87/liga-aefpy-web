import test from "node:test";
import assert from "node:assert/strict";
import { canPlay, compatible, platforms, supportedDevices } from "../src/app/(public)/comunidad/platforms";

test("PlayStation, Xbox y PC pueden jugar entre sí en ambas direcciones", () => {
  assert.deepEqual(platforms, ["PlayStation", "Xbox", "PC"]);
  for (const a of platforms) {
    for (const b of platforms) assert.ok(canPlay(a, [b]));
  }
});

test("los perfiles y convocatorias móviles quedan fuera de Comunidad", () => {
  for (const device of ["Android", "iOS", "desconocida"]) {
    assert.deepEqual(compatible(device), []);
    assert.equal(canPlay(device, [device]), false);
    assert.equal(canPlay(device, ["Xbox"]), false);
    assert.equal(canPlay("PC", [device]), false);
  }
  assert.deepEqual(supportedDevices(["Android", "iOS"]), []);
});

test("los perfiles mixtos conservan las plataformas compatibles", () => {
  assert.deepEqual(supportedDevices(["iOS", "Xbox", "PC"]), ["Xbox", "PC"]);
  assert.ok(canPlay("PlayStation", ["Android", "Xbox"]));
});
