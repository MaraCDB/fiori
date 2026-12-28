import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const frameScript = readFileSync(new URL("../site/frame.js", import.meta.url), "utf8");
class KeyboardEvent {
  constructor(type, options) {
    Object.assign(this, { type }, options);
  }
}
const { chooseFrame, canSwitch, canGoFullscreen, pressControl } = vm.runInNewContext(`${frameScript}\nFlowerShopFrame`, { KeyboardEvent });

const desktop = { width: 1440, height: 900, hasFinePointer: true, choice: "phone" };

test("a desktop window shows the chosen frame", () => {
  assert.equal(chooseFrame(desktop), "phone");
  assert.equal(chooseFrame({ ...desktop, choice: "console" }), "console");
  assert.equal(canSwitch(desktop), true);
});

test("a narrow desktop window keeps the phone even when the console was chosen", () => {
  const narrow = { ...desktop, width: 1000, choice: "console" };
  assert.equal(chooseFrame(narrow), "phone");
  assert.equal(canSwitch(narrow), false);
});

test("a low desktop window shows the console, or no frame when it is narrow too", () => {
  const low = { ...desktop, height: 600 };
  assert.equal(chooseFrame(low), "console");
  assert.equal(canSwitch(low), false);
  assert.equal(chooseFrame({ ...low, width: 1000 }), "none");
  assert.equal(chooseFrame({ ...low, height: 500 }), "none");
});

test("touch devices play without a frame", () => {
  const tablet = { ...desktop, hasFinePointer: false };
  assert.equal(chooseFrame(tablet), "none");
  assert.equal(canSwitch(tablet), false);
});

test("the full screen button shows only when full screen is possible and not already on", () => {
  const browserTab = { isSupported: true, isFullscreen: false, hasBrowserBars: true };
  assert.equal(canGoFullscreen(browserTab), true);
  assert.equal(canGoFullscreen({ ...browserTab, isSupported: false }), false);
  assert.equal(canGoFullscreen({ ...browserTab, isFullscreen: true }), false);
  assert.equal(canGoFullscreen({ ...browserTab, hasBrowserBars: false }), false);
});

const createGame = (isFocusInGame) => {
  const events = [];
  const record = (target) => ({ dispatchEvent: ({ key }) => events.push(`${target} ${key}`), click: () => events.push(`${target} click`) });
  const activeElement = record("seed");
  return {
    events,
    ownerDocument: { activeElement, body: record("body") },
    contains: () => isFocusInGame,
    classList: { add: () => {} }
  };
};

test("the console controls act on the focused button", () => {
  const game = createGame(true);
  ["up", "a", "b"].forEach((control) => pressControl(control, game));
  assert.deepEqual(game.events, ["seed ArrowUp", "seed click", "seed Escape"]);
});

test("without a focused button the controls reach the page, and A picks the first one", () => {
  const game = createGame(false);
  ["a", "b", "left"].forEach((control) => pressControl(control, game));
  assert.deepEqual(game.events, ["body ArrowRight", "body Escape", "body ArrowLeft"]);
});
