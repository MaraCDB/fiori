import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { drawFlowers } from "../integrazione/draw-flowers.mjs";

const repository = fileURLToPath(new URL("..", import.meta.url));
const readSite = (name) => readFileSync(join(repository, "site", name), "utf8");
const page = readSite("index.html");
const [dataScript, gameScript] = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => match[1]);
const ORIGIN = "https://city.example";
const plain = (value) => JSON.parse(JSON.stringify(value));

function createElement() {
  const listeners = new Map();
  const classes = new Set();
  return {
    inert: false,
    hidden: false,
    classList: {
      contains: (name) => classes.has(name),
      remove: (name) => classes.delete(name),
      toggle: (name, isOn) => (isOn ? classes.add(name) : classes.delete(name))
    },
    addEventListener: (type, listener) => listeners.set(type, listener),
    dispatch: (type, event) => listeners.get(type)?.(event)
  };
}

function openEmbedded({ hash = "#incorporato", isFramed = true } = {}) {
  const messages = [];
  const pressed = [];
  const timers = new Map();
  let timerId = 0;
  let cityButton = null;
  const city = { postMessage: (message, targetOrigin) => messages.push({ ...plain(message), targetOrigin }) };
  const soundButton = createElement();
  const window = createElement();
  window.parent = isFramed ? city : window;
  const game = Object.assign(createElement(), {
    mounted: 0,
    contains: () => false,
    querySelector: (selector) => (selector === ".fs-header-row" ? { prepend: (button) => { cityButton = button; } } : soundButton)
  });
  const context = {
    window,
    location: { hash, origin: ORIGIN },
    document: { createElement, activeElement: null },
    localStorage: { getItem: () => assert.fail("read from localStorage"), setItem: () => assert.fail("written to localStorage") },
    console: { error() {} },
    structuredClone,
    setTimeout: (callback) => { timers.set(++timerId, callback); return timerId; },
    clearTimeout: (id) => timers.delete(id),
    pressControl: (control) => pressed.push(control)
  };
  const scripts = [dataScript, gameScript, "const FlowerShopFrame = { pressControl };", readSite("embed.js"), "FlowerShopGame.mount = (root) => { root.mounted += 1; };", "({ FlowerShopGame, FlowerShopEmbed })"];
  const { FlowerShopGame, FlowerShopEmbed } = vm.runInNewContext(scripts.join("\n"), context);
  const receive = (type, content = {}, envelope = {}) => window.dispatch("message", { origin: ORIGIN, source: city, data: { type: `flower-shop:${type}`, version: 1, ...content }, ...envelope });
  const runTimers = () => {
    const callbacks = [...timers.values()];
    timers.clear();
    callbacks.forEach((callback) => callback());
  };
  return { FlowerShopGame, FlowerShopEmbed, game, window, messages, pressed, timers, soundButton, receive, runTimers, getCityButton: () => cityButton };
}

function startEmbedded(open = { state: null, seeds: [], sound: true, reducedMotion: false }) {
  const session = openEmbedded();
  session.FlowerShopEmbed.start(session.game);
  if (open) {
    session.receive("open", open);
    session.messages.length = 0;
  }
  return session;
}

test("only an iframe with the right address is embedded", () => {
  assert.equal(openEmbedded().FlowerShopEmbed.isEmbedded(), true);
  assert.equal(openEmbedded({ isFramed: false }).FlowerShopEmbed.isEmbedded(), false);
  assert.equal(openEmbedded({ hash: "" }).FlowerShopEmbed.isEmbedded(), false);
});

test("ready repeats with the catalog until the city opens the game", () => {
  const { game, messages, receive, runTimers, timers } = startEmbedded(null);
  runTimers();
  assert.deepEqual(messages.map(({ type, version, targetOrigin }) => ({ type, version, targetOrigin })), Array(2).fill({ type: "flower-shop:ready", version: 1, targetOrigin: ORIGIN }));
  assert.equal(messages[0].catalog.plants.length, 120);
  assert.ok(messages[0].catalog.seeds.includes("sunflower"));
  assert.equal(game.mounted, 0);
  receive("open", { state: null, seeds: [] });
  assert.equal(game.mounted, 1);
  assert.equal(timers.size, 0);
});

test("messages from other pages, origins and prefixes are ignored", () => {
  const { game, messages, receive } = startEmbedded(null);
  const open = { state: null, seeds: [] };
  receive("open", open, { origin: "https://other.example" });
  receive("open", open, { source: {} });
  receive("open", open, { data: null });
  receive("open", open, { data: { type: "top-pet:open", version: 1, ...open } });
  assert.equal(game.mounted, 0);
  assert.equal(messages.length, 1);
});

test("wrong requests get an error code", () => {
  const wrongVersion = startEmbedded(null);
  wrongVersion.receive("open", { version: 2, seeds: [] });
  assert.equal(wrongVersion.messages.at(-1).code, "version");
  const missingSeeds = startEmbedded(null);
  missingSeeds.receive("open", { state: null });
  assert.equal(missingSeeds.messages.at(-1).code, "open");
  assert.equal(missingSeeds.game.mounted, 0);
  const broken = openEmbedded();
  broken.FlowerShopGame.mount = () => { throw new Error("broken"); };
  broken.FlowerShopEmbed.start(broken.game);
  broken.receive("open", { state: null, seeds: [] });
  assert.equal(broken.messages.at(-1).code, "state");
});

test("the state comes back, given seeds arrive once and unknown ones are ignored", () => {
  const seeds = ["strawberry", "strawberry", "sunflower", "unknown", 7, null];
  const first = startEmbedded({ state: null, seeds, sound: false, reducedMotion: true });
  const state = plain(first.FlowerShopGame.loadState());
  assert.deepEqual(state.newGifts, ["strawberry"]);
  assert.equal(state.foundSeeds.filter((seedId) => seedId === "strawberry").length, 1);
  assert.equal(state.soundOn, false);
  assert.equal(first.soundButton.hidden, true);
  assert.equal(first.game.classList.contains("is-motion-reduced"), true);

  const second = startEmbedded({ state: { ...state, newGifts: [], place: "garden" }, seeds, sound: true });
  const nextState = plain(second.FlowerShopGame.loadState());
  assert.deepEqual(nextState.newGifts, []);
  assert.deepEqual(nextState.foundSeeds, state.foundSeeds);
  assert.equal(nextState.place, "garden");
  assert.equal(nextState.soundOn, true);
});

test("a damaged state still opens the game", () => {
  ["broken", 3, [], { garden: 5, foundSeeds: { length: 9 }, nursery: "x", potStyles: [{}], discovered: ["__proto__"] }].forEach((state) => {
    const { game, FlowerShopGame } = startEmbedded({ state, seeds: [] });
    assert.equal(game.mounted, 1, JSON.stringify(state));
    assert.equal(FlowerShopGame.loadState().garden.length, 6);
  });
});

test("many changes send one state, and nothing follows the closing one", () => {
  const { FlowerShopGame, game, window, messages, receive, runTimers, getCityButton, timers } = startEmbedded();
  FlowerShopGame.saveState({ ...FlowerShopGame.loadState(), place: "garden" });
  FlowerShopGame.saveState({ ...FlowerShopGame.loadState(), gardenPot: 4 });
  assert.equal(messages.length, 0);
  runTimers();
  assert.equal(messages.length, 1);
  assert.equal(messages[0].state.gardenPot, 4);

  FlowerShopGame.saveState({ ...FlowerShopGame.loadState(), gardenPot: 2 });
  getCityButton().dispatch("click");
  assert.equal(messages.at(-1).type, "flower-shop:close");
  assert.equal(messages.at(-1).state.gardenPot, 2);
  assert.equal(game.inert, true);
  receive("close");
  FlowerShopGame.saveState(FlowerShopGame.loadState());
  window.dispatch("pagehide");
  assert.equal(messages.length, 2);
  assert.equal(timers.size, 0);
});

test("a page that goes away sends its state", () => {
  const { window, messages } = startEmbedded();
  window.dispatch("pagehide");
  assert.equal(messages.at(-1).type, "flower-shop:state");
});

test("console keys work on press only, never while paused", () => {
  const { game, pressed, receive } = startEmbedded();
  receive("key", { key: "ArrowUp", down: true });
  receive("key", { key: "ArrowUp", down: false });
  receive("key", { key: "Enter", down: true });
  receive("key", { key: "a", down: true });
  receive("pause", { on: true });
  assert.equal(game.inert, true);
  receive("key", { key: "b", down: true });
  receive("pause", { on: false });
  assert.equal(game.inert, false);
  receive("key", { key: "b", down: true });
  assert.deepEqual(pressed, ["up", "a", "b"]);
});

test("every flower image stands alone", () => {
  const flowers = drawFlowers(page);
  assert.equal(new Set(flowers.map(({ id }) => id)).size, 120);
  flowers.forEach(({ id, image }) => {
    assert.match(id, /^[a-z-]+$/);
    assert.match(image, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="400" height="488"/);
    assert.doesNotMatch(image, /undefined|NaN|class="fs-(?!plant)|var\(/, id);
    [...image.matchAll(/url\(#([^)]+)\)/g)].forEach(([, patternId]) => assert.ok(image.includes(`id="${patternId}"`), `${id}: ${patternId}`));
  });
});

test("the sync script copies the game, the flowers and the bridge", () => {
  const folder = mkdtempSync(join(tmpdir(), "flower-shop-"));
  try {
    const source = join(folder, "fiori");
    const target = join(folder, "top-pop");
    ["site", "integrazione"].forEach((name) => cpSync(join(repository, name), join(source, name), { recursive: true }));
    const git = (...args) => execFileSync("git", ["-C", source, "-c", "user.name=test", "-c", "user.email=test@example.com", "-c", "core.autocrlf=false", ...args], { stdio: "pipe" });
    git("init");
    git("add", ".");
    git("commit", "-m", "test");
    const sync = () => execFileSync(process.execPath, [join(source, "integrazione", "sync-flower-shop.mjs"), target], { stdio: "pipe" });
    mkdirSync(join(target, "docs"), { recursive: true });
    assert.throws(sync, /Not the top-pop repository/);
    writeFileSync(join(target, "publish.json"), "{}");
    sync();
    const copy = join(target, "public", "flower-shop");
    ["index.html", "frame.js", "embed.js", "garden.jpg", "font"].forEach((name) => assert.ok(existsSync(join(copy, name)), name));
    assert.equal(readdirSync(join(copy, "flowers")).length, 120);
    const { commit } = JSON.parse(readFileSync(join(copy, "VERSION.json"), "utf8"));
    assert.ok(readFileSync(join(target, "src", "flower-shop", "flower-shop-bridge.ts"), "utf8").startsWith(`// Copied from fiori ${commit.slice(0, 7)}`));
    sync();
    writeFileSync(join(source, "site", "new.txt"), "x");
    assert.throws(sync, /uncommitted changes/);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
