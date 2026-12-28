import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const page = readFileSync(new URL("../site/index.html", import.meta.url), "utf8");
const [dataScript, gameScript] = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => match[1]);
const { game, data } = vm.runInNewContext(`${dataScript}\n${gameScript}\n({ game: FlowerShopGame, data: FLOWER_SHOP_DATA })`, { structuredClone });
const shopSeeds = data.seeds.filter((seed) => !seed.place);
const allPlants = [...data.basePlants, ...data.plants];

const assertUnique = (values, label) => assert.equal(new Set(values).size, values.length, label);

test("the shop has ten seeds and every seed looks different", () => {
  assert.equal(shopSeeds.length, 10);
  ["id", "name", "look", "color", "pattern", "head", "leaves"].forEach((field) => assertUnique(data.seeds.map((seed) => seed[field]), field));
});

test("every seed grows and every pair of seeds has one plant", () => {
  data.seeds.forEach((seed) => assert.equal(data.basePlants.filter((plant) => plant.parents[0] === seed.id).length, 1, seed.id));
  const pairs = data.seeds.flatMap((first, index) => data.seeds.slice(index + 1).map((second) => [first.id, second.id]));
  assert.equal(data.plants.length, pairs.length);
  pairs.forEach(([first, second]) => assert.ok(game.findPlant(first, second), `${first} + ${second}`));
});

test("no two plants share id, name, clue, phrase or look", () => {
  ["id", "name", "clue", "phrase"].forEach((field) => assertUnique(allPlants.map((plant) => plant[field]), field));
  assertUnique(allPlants.map((plant) => `${plant.shapeFrom}:${plant.colorFrom}`), "look");
  data.plants.forEach((plant) => assert.deepEqual([plant.shapeFrom, plant.colorFrom].sort(), [...plant.parents].sort(), plant.id));
});

test("every plant can be drawn", () => {
  allPlants.forEach((plant) => assert.doesNotMatch(game.drawPlantImage(plant.id), /undefined|NaN/, plant.id));
});

test("a reload remembers which shop objects already gave their seed", () => {
  const { searchedSpots } = game.restoreState({ searchedSpots: ["boot", "radio", "cat", "photo", "unknown"] });
  assert.deepEqual([...searchedSpots], ["boot", "radio", "cat"]);
});
