// Builds a self-contained review sheet from content/. Usage: node scripts/build-review.mjs <output.html>
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const output = process.argv[2];
if (!output) throw new Error("Usage: node scripts/build-review.mjs <output.html>");

const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const albums = read("content/albums.json");
const order = Object.values(albums).flat();
const cards = readdirSync("content/cards")
  .map((file) => read(`content/cards/${file}`))
  .sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug));
const sources = read("content/sources.json");
const opened = read("content/source-checks.json");
const names = { ...read("content/planned.json"), ...Object.fromEntries(cards.map((c) => [c.slug, c.name])) };
const tints = ["#ffd45e", "#f7a3b5", "#93d9b3", "#8fc7f5", "#ffb27d"];

const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const label = (slug) => esc(slug.replaceAll("-", " ").replace(/^./, (c) => c.toUpperCase()));

const check = (id, name) =>
  `<fieldset data-item="${esc(id)}"><legend>${name}</legend>${["Confirmed", "Problem"]
    .map(
      (v) =>
        `<label><input type="radio" id="${esc(id)}-${v}" name="${esc(id)}" value="${v}"><span>${v}</span></label>`,
    )
    .join("")}</fieldset>`;

// What Claude found when it opened the pages. It helps a reviewer, and never counts as their check.
const found = (id) => {
  const o = opened[id];
  if (!o) return "";
  const pages = Object.entries(o.sources).map(
    ([k, v]) => `${esc(sources[k].publisher)} ${v === "full" ? "supports it" : "supports part of it"}`,
  );
  return `<p class="note"><b>${o.enough ? "Sources opened, fact supported" : "Sources opened, more needed"}</b> (Claude, ${esc(o.opened)}): ${pages.join("; ")}. ${esc(o.note)}</p>`;
};

const fact = (
  card,
  f,
) => `<li><p class="fact">${esc(f.text)}${f.asOf ? ` <small>As of ${esc(f.asOf)}</small>` : ""}</p>
<p class="src">${f.sources
  .map(
    (k) =>
      `<a href="${esc(sources[k].url)}">${esc(sources[k].publisher)}</a>${sources[k].kind === "primary" ? " (primary)" : ""}`,
  )
  .join(", ")}</p>
${f.reviewerNote ? `<p class="note"><b>Check:</b> ${esc(f.reviewerNote)}</p>` : ""}${found(`${card.slug}.${f.id}`)}${check(`${card.slug}.${f.id}`, `Result for ${label(f.id)}`)}</li>`;

const section = (card, i) => `<section id="${card.slug}"><div class="wrap card-row"><div><div class="card">
<div class="art" style="background:${tints[i % 5]}"><img alt="Card artwork" src="data:image/svg+xml;base64,${readFileSync(`public${card.image.path}`).toString("base64")}"></div>
<b>${esc(card.name)}</b><span>${label(card.kind)}</span></div><p class="credit">${label(card.album)}. ${esc(card.image.credit)}.</p></div>
<div><h2>${esc(card.name)}</h2><p class="intro">${esc(card.intro)}</p><ul>${card.facts.map((f) => fact(card, f)).join("")}</ul>
<h3>${esc(card.question.text)}</h3><p><b>${esc(card.question.correct)}</b> (right), ${card.question.wrong.map(esc).join(", ")}</p>
<h3>Connected to</h3><p>${card.connections.map((c) => `<b>${esc(names[c.to])}</b>: ${esc(c.because)}`).join("<br>")}</p>
<label class="comment" for="${card.slug}-comment">Comment on this card</label><textarea id="${card.slug}-comment" data-comment="${card.slug}" rows="2"></textarea></div></div></section>`;

const total = cards.reduce((n, c) => n + c.facts.length, 0);
writeFileSync(
  output,
  `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Worldful card review</title>
<meta name="claude:search" content="Editorial review sheet for 150 draft collectible knowledge cards about countries, landmarks, companies, languages and scripts, grouped by album. Each fact lists its sources and warnings; a reviewer opens the source, marks the fact confirmed or a problem, adds comments and copies the result. Bright map colours with illustrated cards.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gabarito:wght@800&family=Figtree:wght@400;600&display=swap">
<style>
:root{color-scheme:light dark;--bg:light-dark(#fff,#071d33);--ink:light-dark(#10233a,#eef6ff);--soft:light-dark(#4a5d73,#a9c0d8);--line:light-dark(#ccd8e4,#23415f);--panel:light-dark(#eaf4ff,#0d2b49);--link:light-dark(#0b5cad,#8fc7f5)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Figtree,system-ui,sans-serif;overflow-x:clip}
h1,h2,h3,.card b{font-family:Gabarito,system-ui,sans-serif;font-weight:800;line-height:1.05;margin:0}h1{font-size:clamp(36px,6vw,52px)}h2{font-size:36px}h3{font-size:20px;margin:26px 0 6px}p{margin:0}a{color:var(--link)}
.wrap{max-width:1080px;margin:auto;padding-inline:max(16px,4vw)}header{background:#0b5cad;color:#fff;padding-block:44px}header p{max-width:62ch;margin-top:14px;font-size:18px}
.bar{position:sticky;top:0;z-index:2;background:#083f7a;color:#fff}.bar .wrap{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;padding-block:8px}.bar p{margin-right:auto}
select{font:16px/1.2 Figtree,system-ui,sans-serif;min-height:44px;max-width:100%;border:0;border-radius:10px;padding:10px;background:#fff;color:#10233a}#next{background:#fff;color:#083f7a}
button{font:600 16px/1.2 Figtree,system-ui,sans-serif;min-height:44px;border:0;border-radius:10px;padding:10px 18px;cursor:pointer;background:#d92d3a;color:#fff}:focus-visible{outline:3px solid #ffce3a;outline-offset:2px}
html{scroll-padding-top:72px}section{padding-block:44px;border-bottom:1px solid var(--line)}.card-row{display:grid;grid-template-columns:230px minmax(0,1fr);gap:36px}
.card{background:#fff;color:#10233a;border:1px solid #10233a26;border-radius:12px;padding:8px;aspect-ratio:5/7;display:flex;flex-direction:column;max-width:230px}.art{flex:1;min-height:0;border-radius:7px;overflow:hidden;display:grid;place-items:center}.art>svg{width:100%;height:100%}.card b{font-size:21px;padding:9px 4px 2px}.card span{font-size:14px;padding:0 4px 3px}
.credit{font-size:14px;color:var(--soft);margin-top:10px;max-width:230px}.intro{font-size:19px;margin:8px 0 18px;max-width:60ch}ul{list-style:none;margin:0;padding:0}li{padding:16px 0;border-top:1px solid var(--line)}.fact{font-weight:600;font-size:17px}small{font-weight:400;font-size:14px;color:var(--soft)}.src{margin-top:4px}.note{background:var(--panel);border-radius:8px;padding:8px 12px;margin-top:8px;font-size:15px}
fieldset{border:0;padding:0;margin:10px 0 0;display:flex;gap:8px}legend{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}fieldset label{position:relative;cursor:pointer}input[type=radio]{position:absolute;inset:0;opacity:0;width:100%;height:100%;margin:0;cursor:pointer}fieldset span{display:inline-block;border:2px solid var(--line);border-radius:22px;padding:9px 18px}input:focus-visible+span{outline:3px solid #ffce3a}input[value=Confirmed]:checked+span{background:#cdeed6;color:#0d3b1e;border-color:#2e8b4c}input[value=Problem]:checked+span{background:#ffd9d6;color:#5a1210;border-color:#c33}
.comment{display:block;font-weight:600;margin:24px 0 6px}textarea{width:100%;font:16px/1.5 Figtree,system-ui,sans-serif;color:inherit;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:10px}
@media(max-width:700px){html{scroll-padding-top:180px}.card-row{grid-template-columns:minmax(0,1fr);gap:20px}.card{width:200px}.credit{max-width:none}}
</style></head><body>
<header><div class="wrap"><h1>${cards.length} cards, ready to be checked</h1><p>These are drafts written with AI from search results. Nobody has opened the sources yet. For each fact, open the source, confirm that it says the same thing, and mark it. Whoever approves a card must not be its author.</p></div></header>
<div class="bar"><div class="wrap"><p id="count" role="status">0 of ${total} facts checked</p><select id="jump" aria-label="Go to a card"><option value="">Go to a card</option>${Object.entries(
    albums,
  )
    .map(
      ([album, slugs]) =>
        `<optgroup label="${label(album)}">${slugs.map((slug) => `<option value="${slug}">${esc(names[slug])}</option>`).join("")}</optgroup>`,
    )
    .join(
      "",
    )}</select><button id="next">Next unchecked</button><button id="copy">Copy my review</button></div></div>
<main>${cards.map(section).join("")}</main>
<script>
{
const KEY="worldful-review-1",$$=s=>[...document.querySelectorAll(s)];let S={};try{S=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
const count=()=>{const v=$$("input:checked");document.getElementById("count").textContent=v.length+" of ${total} facts checked"+(v.some(i=>i.value==="Problem")?", "+v.filter(i=>i.value==="Problem").length+" with a problem":"")};
const save=e=>{const t=e.target;if(t.id==="jump")return;S[t.type==="radio"?t.name:t.id]=t.value;try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}count()};
$$("input").forEach(i=>i.checked=S[i.name]===i.value);$$("textarea").forEach(t=>t.value=S[t.id]||"");count();
document.addEventListener("change",save);document.addEventListener("input",e=>e.target.matches("textarea")&&save(e));
document.getElementById("jump").addEventListener("change",e=>{const s=document.getElementById(e.target.value);e.target.value="";s?.scrollIntoView()});
document.getElementById("next").addEventListener("click",()=>{const f=$$("fieldset").find(f=>!f.querySelector(":checked"));if(f){f.closest("li").scrollIntoView();f.querySelector("input").focus({preventScroll:true})}});
document.getElementById("copy").addEventListener("click",e=>{const b=e.currentTarget,done=t=>{b.textContent=t;setTimeout(()=>b.textContent="Copy my review",2500)};
const lines=$$("fieldset").map(f=>f.dataset.item+": "+(f.querySelector(":checked")?.value||"Not checked")).concat($$("textarea").filter(t=>t.value.trim()).map(t=>t.dataset.comment+" comment: "+t.value.trim()));
navigator.clipboard.writeText("Worldful card review\\n"+lines.join("\\n")).then(()=>done("Copied"),()=>done("Copying was blocked"))});
}
</script></body></html>
`,
);
