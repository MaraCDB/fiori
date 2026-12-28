import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const page = readFileSync(new URL("../site/index.html", import.meta.url), "utf8");
const [dataScript, gameScript] = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => match[1]);

const createStorage = (entries = {}) => {
  const values = new Map(Object.entries(entries));
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
};
const openGame = (localStorage = createStorage()) =>
  vm.runInNewContext(`${dataScript}\n${gameScript}\nFlowerShopGame`, { localStorage, structuredClone });
const plain = (value) => JSON.parse(JSON.stringify(value));

test("progress comes back after a reload", () => {
  const storage = createStorage();
  const firstVisit = openGame(storage);
  firstVisit.keepProgress();
  const progress = {
    place: "garden",
    foundSeeds: ["sunflower", "cactus", "strawberry", "mushroom"],
    searchedSpots: ["boot"],
    readLetters: ["forest-invite"],
    exploredPlaces: ["forest"],
    discovered: ["sunflower", "cactus"].map((seedId) => findBasePlant(seedId)),
    nursery: { seedId: "strawberry", waterings: 2 },
    potStyles: [null, "forest", null, null, null, null],
    gardenPot: 3,
    soundOn: false
  };
  progress.garden = [progress.discovered[0], null, null, null, null, progress.discovered[1]];
  firstVisit.saveState({ ...firstVisit.loadState(), ...progress });

  const secondVisit = openGame(storage);
  secondVisit.keepProgress();
  const state = plain(secondVisit.loadState());
  Object.entries(progress).forEach(([field, value]) => assert.deepEqual(state[field], value, field));
});

test("a plant left while blooming asks for one more watering", () => {
  const { restoreState } = openGame();
  const state = plain(restoreState({ nursery: { seedId: "cactus", waterings: 3 }, phase: "growing" }));
  assert.deepEqual(state.nursery, { seedId: "cactus", waterings: 2 });
  assert.equal(state.phase, "idle");
});

test("cards, trips and crossings left halfway are closed", () => {
  const { restoreState } = openGame();
  const state = plain(restoreState({
    phase: "searching",
    card: { kind: "letter", letterId: "forest-invite" },
    expedition: { place: "forest", searched: ["tree"] },
    slots: ["sunflower", "cactus"],
    plantId: "sunflower-cactus"
  }));
  assert.deepEqual([state.phase, state.card, state.expedition, state.slots, state.plantId], ["idle", null, null, [null, null], null]);
});

test("unknown or damaged values never break the game", () => {
  const { restoreState, loadState } = openGame();
  const initialState = plain(loadState());
  const damaged = {
    place: "moon", foundSeeds: ["ghost"], discovered: "all", exploredPlaces: [null], searchedSpots: 4, newGifts: ["ghost"],
    readLetters: {}, nursery: { seedId: "ghost", waterings: "x" }, garden: ["ghost"], potStyles: null, gardenPot: 99
  };
  [damaged, null, 7, "text", []].forEach((saved) => assert.deepEqual(plain(restoreState(saved)), initialState));
});

test("unreadable or blocked storage starts a new game", () => {
  const blockedStorage = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };
  [createStorage({ "fiori.v1": "{broken" }), blockedStorage].forEach((storage) => {
    const game = openGame(storage);
    const initialState = plain(game.loadState());
    game.keepProgress();
    assert.deepEqual(plain(game.loadState()), initialState);
    game.saveState({ ...game.loadState(), place: "garden" });
    assert.equal(game.loadState().place, "garden");
  });
});

test("nothing is written when a host game keeps the state", () => {
  const storage = createStorage();
  const game = openGame(storage);
  game.saveState({ ...game.loadState(), place: "garden" });
  assert.equal(storage.getItem("fiori.v1"), null);
});

test("deleting the progress brings back a new game, also after a reload", () => {
  const storage = createStorage();
  const game = openGame(storage);
  const initialState = plain(game.loadState());
  game.keepProgress();
  assert.equal(game.hasProgress(), false);
  game.saveState({ ...game.loadState(), place: "garden", discovered: [findBasePlant("cactus")], exploredPlaces: ["forest"], soundOn: false });
  assert.equal(game.hasProgress(), true);

  game.clearProgress();
  assert.equal(game.hasProgress(), false);
  assert.deepEqual(plain(game.loadState()), { ...initialState, soundOn: false });

  const nextVisit = openGame(storage);
  nextVisit.keepProgress();
  assert.deepEqual(plain(nextVisit.loadState()), { ...initialState, soundOn: false });
});

test("a found seed, a planted seed or a trip count as progress", () => {
  const game = openGame();
  const initialState = game.loadState();
  [{ foundSeeds: [...initialState.foundSeeds, "tulip"] }, { nursery: { seedId: "cactus", waterings: 0 } }, { exploredPlaces: ["forest"] }].forEach((changes) => {
    game.saveState({ ...initialState, ...changes });
    assert.equal(game.hasProgress(), true, JSON.stringify(changes));
  });
});

function findBasePlant(seedId) {
  const basePlants = vm.runInNewContext(`${dataScript}\nFLOWER_SHOP_DATA.basePlants`);
  return basePlants.find((plant) => plant.parents[0] === seedId).id;
}
