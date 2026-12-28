import vm from "node:vm";

/** Draws every plant of the game page as a standalone SVG image. */
export function drawFlowers(page) {
  const [dataScript, gameScript] = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => match[1]);
  const game = vm.runInNewContext(`${dataScript}\n${gameScript}\nFlowerShopGame`, { structuredClone });
  return Array.from(game.listCatalog().plants, (id) => ({ id, image: game.drawPlantImage(id) }));
}
