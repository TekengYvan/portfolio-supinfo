import { biography } from "./src/biography.mjs";
import { createServer } from "vite";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";

const server = await createServer({
  configFile: false, optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false }, appType: "custom",
});
const { projects, certificates } = await server.ssrLoadModule("/src/portfolioData.js")
  .finally(() => server.close());

const home = readFileSync("dist/index.html", "utf8");
const startup = home.match(/<style id="startup-style">[\s\S]*?<\/script>/)[0];
const profile = JSON.parse(home.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
const base = profile.url;
const person = profile.mainEntity;
person.knowsLanguage = ["Français", "Anglais", "Chinois"];
person.hasCredential = certificates.filter(c => c.verifyUrl).map(c => ({
  "@type": "EducationalOccupationalCredential",
  name: c.name, url: c.verifyUrl,
}));
const escape = value => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const pages = new Map([[base, person.image]]);
const route = project => "/projets/" + project.slug + "/";
const links = projects.map(p => `<li><a href="${route(p)}">${escape(p.name)}</a></li>`).join("\n");
const nav = '<nav><a href="/">YVAN.TEKENG</a><a href="/#projects">Projets</a><a href="/#contact">Contact</a></nav>';
const css = `
body{margin:0;background:#f5f8fa;color:#142e41;font:17px/1.65 system-ui,sans-serif}
main{max-width:1000px;margin:auto;padding:0 6vw 60px}nav{display:flex;align-items:center;gap:4vw;padding:24px 0;border-bottom:1px solid #bccfd7;font-size:14px}
a{color:#006e7c;text-underline-offset:4px}nav a:first-child{margin-right:auto;font-weight:800;text-decoration:none}
header{display:grid;grid-template-columns:1fr minmax(220px,30%);gap:5%;align-items:center;margin:50px 0}
h1,h2,h3{line-height:1.15;letter-spacing:-.035em;text-wrap:balance}h1{font-size:clamp(2.1rem,5vw,4rem);margin:.25em 0}
h2{margin:1.5em 0 .6em;border-top:1px solid #bccfd7;padding-top:1em}p{max-width:76ch}strong,small{color:#006e7c}
figure{margin:0}img{display:block;width:100%;height:auto;border-radius:12px}figcaption{font-size:13px;margin-top:6px}
.work-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:22px 40px}
.work-list article{border-top:1px solid #a9bfc9;padding-bottom:16px}.work-list p{font-size:16px}.work-list h3{margin-bottom:0}
ul{columns:2;padding-left:1.2em}li{break-inside:avoid;padding:4px 0}
@media(max-width:640px){header{display:flex;flex-direction:column-reverse;align-items:start;gap:18px;margin:24px 0}figure img{width:150px}ul{columns:1}nav{font-size:12px}}
@media(prefers-color-scheme:dark){body{background:#0d1822;color:#e9f0f5}a,small,strong{color:#75d9dc}}`;
function page(path, title, description, image, schema, content) {
  const url = new URL(path, base).href;
  if (pages.has(url)) throw Error("Duplicate page " + url);
  pages.set(url, image);
  const doc = `<!doctype html><html lang="fr"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${startup}
<link rel="icon" href="/favicon.svg"><title>${escape(title)}</title>
<meta name="description" content="${escape(description)}"><meta name="author" content="${person.name}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${url}">
<meta property="og:url" content="${url}"><meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:type" content="website">
<meta property="og:image" content="${escape(image)}"><meta property="og:image:alt" content="${escape(title)}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify({ ...schema, url, description }).replaceAll("<","\\u003c")}</script>
${home.match(/<(?:script type="module"|link rel="stylesheet")[^>]*>(?:<\/script>)?/g).join("\n")}
</head><body><div id="root"><style>${css}</style><main>${nav}${content}</main></div></body></html>`;
  mkdirSync("dist" + path, { recursive: true });
  writeFileSync("dist" + path + "index.html", doc);
}
for (const p of projects) {
  if (!/^[a-z0-9-]+$/.test(p.slug)) throw Error("Unexpected slug " + p.slug);
  const src = [p.gallery?.[0]?.src, p.image].find(s => s?.startsWith("/") && existsSync("dist" + s));
  const image = src ? new URL(src, base).href : person.image;
  const title = p.name + " — " + person.name;
  const text = p.description[0];
  page(route(p), title, text, image, {
    "@context": "https://schema.org", "@type": "CreativeWork", name: p.name,
    inLanguage: "fr", contributor: person, image, keywords: p.tech,
  }, `<h1>${escape(p.name)}</h1><a href="/#about">${person.name}</a>
    <p>${escape(text)}</p>${src ? `<img src="${escape(src)}" alt="${escape(p.name)}">` : ""}
    ${(p.about?.[0] || "").split("\n\n").map(t=>`<p>${escape(t)}</p>`).join("")}
    <h2>Technologies</h2><p>${escape(p.tech.join(" · "))}</p>
    <a href="/#projects">Retour aux projets</a>`);
}
const about = biography.map(({ title, text }) =>
  `<h3>${escape(title[0])}</h3><p>${escape(text[0])}</p>`
).join("");
const homepage = home
  .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script type="application/ld+json">${JSON.stringify(profile).replaceAll("<", "\\u003c")}</script>`)
  .replace("<h2>Projets</h2>", `<details><summary>Lire davantage</summary>${about}</details><h2>Projets</h2>`)
  .replace("<h2>Profils et contact</h2>", "<ul>" + links + "</ul><h2>Profils et contact</h2>");
writeFileSync("dist/index.html", homepage);
writeFileSync("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${Array.from(pages, ([url,img]) => `  <url><loc>${url}</loc><image:image><image:loc>${escape(img)}</image:loc></image:image></url>`).join("\n")}
</urlset>\n`);
