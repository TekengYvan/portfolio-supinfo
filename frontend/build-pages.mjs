import { createServer } from "vite";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";

const server = await createServer({
  configFile: false, optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false }, appType: "custom",
});
const { projects, certificates } = await server.ssrLoadModule("/src/portfolioData.js")
  .finally(() => server.close());

const home = readFileSync("dist/index.html", "utf8");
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
const bioCss = readFileSync("biography.css", "utf8");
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
function page(path, title, description, image, schema, content, interactive = false) {
  const url = new URL(path, base).href;
  if (pages.has(url)) throw Error("Duplicate page " + url);
  pages.set(url, image);
  const doc = `<!doctype html><html lang="fr"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="/favicon.svg"><title>${escape(title)}</title>
<meta name="description" content="${escape(description)}"><meta name="author" content="${person.name}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${url}">
<meta property="og:url" content="${url}"><meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:type" content="${interactive ? "website" : "profile"}">
<meta property="og:image" content="${escape(image)}"><meta property="og:image:alt" content="${escape(title)}">
<meta name="twitter:card" content="${interactive ? "summary_large_image" : "summary"}">
<script type="application/ld+json">${JSON.stringify({ ...schema, url, description }).replaceAll("<","\\u003c")}</script>
${interactive ? home.match(/<(?:script type="module"|link rel="stylesheet")[^>]*>(?:<\/script>)?/g).join("\n") : ""}
</head><body><div id="root"><style>${interactive ? css : bioCss}</style><main>${nav}${content}</main></div></body></html>`;
  mkdirSync("dist" + path, { recursive: true });
  writeFileSync("dist" + path + "index.html", doc);
}
const bioTitle = person.name + " — Biographie, compétences et projets";
const bioDescription = "Ingénieur des travaux en génie logiciel à Douala, Yvan Tekeng est major de la promotion 2026 à l’IAI-Cameroun et finaliste régional africain du GCD4F avec NextLuk.";
const verified = certificates.filter(c => c.verifyUrl);
page("/biographie/", bioTitle, bioDescription, person.image,
  { ...profile, name: bioTitle, mainEntity: { ...person, mainEntityOfPage: base + "biographie/" } }, `
<header>
  <div>
    <small>Douala · Cameroun</small>
    <h1>${person.name}</h1>
    <p class="role">Ingénieur des travaux en génie logiciel</p>
    <p>Yvan Tekeng conçoit des applications web et mobiles. Ses travaux portent sur la sécurité des systèmes, le traitement des données et la communication entre applications et objets connectés.</p>
    <p>Major de la promotion 2026 en génie logiciel à l’IAI-Cameroun, il a également atteint les finales régionales africaines du GCD4F avec l’équipe de NextLuk.</p>
    <div class="actions"><a href="/cv/Tekeng-Yvan-FR.pdf">CV en français ↓</a><a href="/cv/Tekeng-Yvan-EN.pdf" lang="en">English CV ↓</a></div>
  </div>
  <figure><img src="/images/tekeng-yvan.jpeg" alt="Portrait de ${person.name}, ingénieur logiciel à Douala" width="952" height="1276"></figure>
</header>
<section><h2>Réalisations majeures</h2><div>
  <article><small>Mode sur mesure · Projet collectif</small>
  <h3><a href="/projets/nextluk/">NextLuk ↗</a></h3>
  <p>Au sein de l’équipe 94, Yvan a participé à la conception d’une plateforme qui permet aux clients, aux stylistes et aux tailleurs de préparer une commande à distance. Le projet associe la prise de mensurations, l’essayage virtuel et le suivi de la confection.</p>
  <p>En mai 2026, l’équipe a accédé aux finales régionales africaines de la neuvième édition du GCD4F, dans la catégorie enseignement supérieur.</p></article>
  <article><small>Sécurité routière · Prototype connecté</small>
  <h3><a href="/projets/lifeline-saver/">Lifeline Saver ↗</a></h3>
  <p>Yvan a conçu un prototype de détection d’accidents qui relie un véhicule équipé de capteurs à une application mobile. Lorsqu’un accident est détecté, le système est conçu pour transmettre une alerte et les coordonnées GPS du véhicule aux contacts d’urgence.</p>
  <p>Ce projet mobilise React Native pour l’application mobile, ainsi que Python et Node.js pour le traitement et la transmission des données.</p></article>
</div></section>
<section><h2>Expérience et formation</h2><div>
  <article><small>2023 – 2026 · IAI-Cameroun</small>
  <h3>Génie logiciel</h3>
  <p>À l’Institut Africain d’Informatique, Yvan a obtenu un diplôme de technicien supérieur avec distinction en 2025, puis une licence professionnelle et un diplôme d’ingénieur des travaux en génie logiciel. En septembre 2026, il a terminé premier de sa promotion.</p>
  <p>Sa formation comprenait l’analyse des besoins, la modélisation UML et le développement en équipe. Lors d’un projet universitaire en sécurité informatique, il a analysé les risques, rédigé des rapports techniques et présenté les mesures de protection proposées.</p></article>
  <article><small>Juin – septembre 2025 · Yaoundé</small>
  <h3>Stage en informatique chez Welldone &amp; Co Enterprise</h3>
  <p>Yvan a installé et configuré des systèmes informatiques, contribué à la sécurisation du réseau et assuré l’assistance technique des utilisateurs internes. Il a également participé au développement de solutions numériques pour l’entreprise.</p></article>
  <article><small>2016 – 2023 · Enseignement secondaire</small>
  <h3>Lycée bilingue de Bobongo Petit Paris</h3>
  <p>Il a suivi la filière scientifique et obtenu le GCE Ordinary Level et le GCE Advanced Level avec distinction.</p></article>
</div></section>
<section><h2>Compétences techniques</h2><div>
  <h3>Applications web et mobiles</h3>
  <p>Yvan utilise React, TypeScript et React Native. Sur <a href="/projets/joblink/">JobLink</a>, une API Django REST relie l’application mobile au portail d’administration et gère les échanges entre clients et prestataires.</p>
  <h3>Conception logicielle et bases de données</h3>
  <p>Son travail couvre la modélisation des données et la gestion des droits d’accès. <a href="/projets/cosmetic-pro/">Cosmetic Pro</a> illustre cette pratique avec une application de gestion de stocks développée en Java Swing, JDBC et MySQL.</p>
  <h3>Cybersécurité et analyse de données</h3>
  <p>Lors d’un hackathon en 2025, Yvan a travaillé sur la <a href="/projets/malware-detection/">classification de fichiers suspects en Python</a>. Il a complété cette expérience par des exercices de détection et de prévention des menaces sur Cisco et TryHackMe.</p>
  <h3>Systèmes embarqués et interfaces interactives</h3>
  <p>Pour <a href="/projets/smartbell/">SmartBell</a>, il a adapté une solution libre de sonnerie scolaire associant Flutter à un contrôleur ESP32. Avec <a href="/projets/mboa360/">Mboa360</a>, il a exploré la cartographie et la visualisation 3D pour présenter le patrimoine culturel camerounais.</p>
</div></section>
<section><h2>Certifications</h2><div>
  <p>Les liens ci-dessous permettent de consulter les justificatifs auprès des organismes de formation ou sur Credly.</p>
  <ul class="proofs">${verified.map(c=>`<li><a href="${escape(c.verifyUrl)}">${escape(c.name)}</a><span>${escape(c.issuer)}</span></li>`).join("")}</ul>
  <a href="/#certifications">Voir toutes les attestations →</a>
</div></section>
<section><h2>Langues et intérêts</h2><div>
  <p>Yvan s’exprime en français et en anglais et possède un niveau intermédiaire en chinois. Il s’intéresse à la recherche en informatique, à la lecture et au football.</p>
</div></section>
<section><h2>Projets</h2><div>
  <details><summary>Consulter les ${projects.length} fiches de projets</summary><ul class="projects">${links}</ul></details>
</div></section>
<section><h2>Contact</h2><div>
  <p><a href="mailto:tekengyvan2@gmail.com">tekengyvan2@gmail.com</a></p>
  <p>${person.sameAs.map((u,i)=>`<a rel="me" href="${u}">${["GitHub","LinkedIn","Credly"][i]}</a>`).join(" · ")}</p>
  <a class="contact" href="/#contact">Contacter Yvan Tekeng →</a>
</div></section>`);

for (const p of projects) {
  if (!/^[a-z0-9-]+$/.test(p.slug)) throw Error("Unexpected slug " + p.slug);
  const src = [p.gallery?.[0]?.src, p.image].find(s => s?.startsWith("/") && existsSync("dist" + s));
  const image = src ? new URL(src, base).href : person.image;
  const title = p.name + " — " + person.name;
  const text = p.description[0];
  page(route(p), title, text, image, {
    "@context": "https://schema.org", "@type": "CreativeWork", name: p.name,
    inLanguage: "fr", contributor: person, image, keywords: p.tech,
  }, `<h1>${escape(p.name)}</h1><a href="/biographie/">${person.name}</a>
    <p>${escape(text)}</p>${src ? `<img src="${escape(src)}" alt="${escape(p.name)}">` : ""}
    ${(p.about?.[0] || "").split("\n\n").map(t=>`<p>${escape(t)}</p>`).join("")}
    <h2>Technologies</h2><p>${escape(p.tech.join(" · "))}</p>
    <a href="/#projects">Retour aux projets</a>`, true);
}
writeFileSync("dist/index.html", home.replace("<h2>Profils et contact</h2>", "<ul>" + links + "</ul><h2>Profils et contact</h2>"));
writeFileSync("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${Array.from(pages, ([url,img]) => `  <url><loc>${url}</loc><image:image><image:loc>${escape(img)}</image:loc></image:image></url>`).join("\n")}
</urlset>\n`);
