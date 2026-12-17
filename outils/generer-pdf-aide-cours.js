// Produit aide-cours.pdf (A4, une page) à partir de aide-cours.html,
// avec le style d'impression de style.css.
// Usage : node outils/generer-pdf-aide-cours.js
// Il faut Playwright (Chromium) et une police japonaise (ex. Noto Sans CJK JP).
const path = require("path");
const { chromium } = require("playwright");
(async () => {
  const racine = path.resolve(__dirname, "..");
  const navigateur = await chromium.launch();
  const page = await navigateur.newPage();
  await page.goto("file://" + path.join(racine, "aide-cours.html"));
  await page.emulateMedia({ media: "print" });
  const hauteur = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.pdf({ path: path.join(racine, "aide-cours.pdf"), preferCSSPageSize: true, printBackground: true });
  console.log("aide-cours.pdf écrit (hauteur imprimée :", hauteur, "px)");
  await navigateur.close();
})();
