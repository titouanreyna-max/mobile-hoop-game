import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (name) => readFile(path.join(root, name), "utf8");
const [html, css, logic, game, icon] = await Promise.all(
  ["index.html", "styles.css", "src/logic.js", "src/game.js", "icon.svg"].map(read)
);

const classicLogic = logic.replace(/^export\s+/gm, "");
const classicGame = game.replace(/import\s*\{[\s\S]*?\}\s*from\s*"\.\/logic\.js";/, "");
if (classicGame === game) {
  throw new Error("Import de logique introuvable");
}

const script = `${classicLogic}\n${classicGame}`;
new Function(script);

const iconUri = `data:image/svg+xml;base64,${Buffer.from(icon).toString("base64")}`;
const preview = html
  .replace(
    '<link rel="icon" href="./icon.svg" type="image/svg+xml" />',
    `<link rel="icon" href="${iconUri}" type="image/svg+xml" />`
  )
  .replace('    <link rel="manifest" href="./manifest.webmanifest" />\n', "")
  .replace(
    '<link rel="stylesheet" href="./styles.css" />',
    `<style>\n${css}\n</style>`
  )
  .replace(
    '<script type="module" src="./src/game.js"></script>',
    `<script>\n${script}\n</script>`
  );

if (
  preview.includes('src="./') ||
  preview.includes('href="./') ||
  preview.includes('type="module"')
) {
  throw new Error("Le fichier autonome contient encore une ressource externe");
}

await writeFile(path.join(root, "preview.html"), preview);
console.log("preview.html généré");
