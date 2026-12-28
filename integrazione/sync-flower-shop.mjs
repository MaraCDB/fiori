/**
 * Copies the flower shop game into Top Pop Ville. Run it from the root of the top-pop repository:
 *   node ../fiori/integrazione/sync-flower-shop.mjs
 * It never runs by itself: updating the copy is always a choice.
 */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { drawFlowers } from "./draw-flowers.mjs";

const source = resolve(fileURLToPath(new URL("..", import.meta.url)));
const target = resolve(process.argv[2] ?? ".");
const git = (...args) => execFileSync("git", ["-C", source, ...args], { encoding: "utf8" }).trim();

if (target === source || !existsSync(join(target, "publish.json")) || !existsSync(join(target, "docs"))) {
  throw new Error(`Not the top-pop repository: ${target}`);
}
if (git("status", "--porcelain", "--", "site", "integrazione")) {
  throw new Error("fiori has uncommitted changes: commit them first, so the copy has a precise version.");
}

const commit = git("rev-parse", "HEAD");
const shortCommit = commit.slice(0, 7);
const gameFolder = join(target, "public", "flower-shop");
const flowerFolder = join(gameFolder, "flowers");
const bridgeFolder = join(target, "src", "flower-shop");

await rm(gameFolder, { recursive: true, force: true });
await cp(join(source, "site"), gameFolder, { recursive: true });
await Promise.all([mkdir(flowerFolder), mkdir(bridgeFolder, { recursive: true })]);
const flowers = drawFlowers(await readFile(join(source, "site", "index.html"), "utf8"));
await Promise.all(flowers.map(({ id, image }) => writeFile(join(flowerFolder, `${id}.svg`), image)));
await writeFile(join(gameFolder, "VERSION.json"), `${JSON.stringify({ source: "fiori", commit, copied: new Date().toISOString().slice(0, 10) }, null, 2)}\n`);
const bridge = await readFile(join(source, "integrazione", "flower-shop-bridge.ts"), "utf8");
await writeFile(join(bridgeFolder, "flower-shop-bridge.ts"), `// Copied from fiori ${shortCommit}: do not edit here.\n${bridge}`);
console.log(`fiori ${shortCommit} copied to public/flower-shop (${flowers.length} flowers) and src/flower-shop/flower-shop-bridge.ts`);
