// Draws public/share.png, the picture shown when somebody shares a link. Usage: node scripts/share-image.mjs
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const font = readFileSync(
  "node_modules/@fontsource-variable/gabarito/files/gabarito-latin-wght-normal.woff2",
);
const card = (slug, tint, turn) =>
  `<div style="width:230px;height:322px;border-radius:18px;background:${tint};transform:rotate(${turn}deg);display:grid;place-items:center;border:10px solid #fff;box-sizing:border-box;margin:0 -18px">
    <div style="width:180px">${readFileSync(`public/art/${slug}.svg`, "utf8")}</div></div>`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<style>@font-face{font-family:G;src:url(data:font/woff2;base64,${font.toString("base64")});font-weight:400 900}
  svg{width:100%;height:auto;display:block}</style>
  <body style="margin:0;height:630px;background:#0b5cad;color:#fff;font-family:G;display:grid;align-content:center;justify-items:center;gap:44px">
  <div style="display:flex">${card("japan", "#ffd9d4", -7)}${card("hangul", "#ffe7a8", 0)}${card("eiffel-tower", "#cdeedd", 7)}</div>
  <div style="font-size:76px;font-weight:800;line-height:1">Collect the world</div></body>`);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: "public/share.png" });
await browser.close();
