import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const page = readFileSync(new URL("../site/index.html", import.meta.url), "utf8");
const [dataScript, gameScript] = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => match[1]);
const { findScrollDirections } = vm.runInNewContext(`${dataScript}\n${gameScript}\nFlowerShopGame`, { structuredClone });

const directionsAt = (scrollTop, scrollHeight = 300) => ({ ...findScrollDirections({ scrollTop, clientHeight: 100, scrollHeight }) });

test("a list that fits needs no arrows", () => {
  assert.deepEqual(directionsAt(0, 100), { up: false, down: false });
  assert.deepEqual(directionsAt(0, 101), { up: false, down: false });
});

test("a long list points to the hidden items", () => {
  assert.deepEqual(directionsAt(0), { up: false, down: true });
  assert.deepEqual(directionsAt(100), { up: true, down: true });
  assert.deepEqual(directionsAt(199.5), { up: true, down: false });
});
