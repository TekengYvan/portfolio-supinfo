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
</head><body><div id="root"><style>${css}</style><main>${nav}${content}</main></div></body></html>`;
  mkdirSync("dist" + path, { recursive: true });
  writeFileSync("dist" + path + "index.html", doc);
}
const bioTitle = person.name + " — Biographie, compétences et projets";
const bioDescription = "De la mode sur mesure à la sécurité routière, découvrez les projets, la formation et les compétences de Yvan Tekeng, ingénieur logiciel à Douala.";
const verified = certificates.filter(c => c.verifyUrl);
page("/biographie/", bioTitle, bioDescription, person.image,
  { ...profile, name: bioTitle, mainEntity: { ...person, mainEntityOfPage: base + "biographie/" } }, `
<header><div><small>DOUALA · CAMEROUN</small>
<h1>${person.name}</h1>
<strong>Ingénieur des travaux en génie logiciel</strong>
<p>Je suis Yvan Tekeng, ingénieur des travaux en génie logiciel à Douala et major de la promotion 2026 en génie logiciel à l’IAI-Cameroun. Je développe des applications web et mobiles. Mes projets réunissent aussi la cybersécurité, l’intelligence artificielle et les objets connectés.</p>
<p><a href="/cv/Tekeng-Yvan-FR.pdf">CV en français</a> · <a href="/cv/Tekeng-Yvan-EN.pdf">English CV</a></p></div>
<figure><img src="/images/tekeng-yvan.jpeg" alt="Portrait de ${person.name}, ingénieur logiciel à Douala"><figcaption>${person.name}</figcaption></figure></header>
<h2>De la prise de mesures à la détection d’accidents</h2>
<p>Comment choisir une tenue sur mesure sans se rendre dans un atelier ? Comment signaler un accident si la personne au volant ne peut pas appeler ? Ces deux questions m’ont amené à travailler sur la manière dont une application reçoit une information, l’interprète et la transmet à la bonne personne.</p>
<h3><a href="/projets/nextluk/">NextLuk</a> · Mode et intelligence artificielle</h3>
<p>Avec l’équipe 94, j’ai travaillé sur une plateforme qui relie clients, stylistes et tailleurs. Le projet associe prise de mesures, essayage virtuel et suivi des commandes. Nous avons atteint les finales régionales africaines du GCD4F en 2026.</p>
<h3><a href="/projets/lifeline-saver/">Lifeline Saver</a> · Sécurité routière</h3>
<p>Ce prototype relie un véhicule connecté à une application mobile. L’objectif est de détecter une situation critique et de transmettre une alerte avec les coordonnées GPS aux contacts d’urgence. Le projet réunit React Native, Python, Node.js et l’Internet des objets.</p>
<h2>Mes compétences en pratique</h2>
<p><strong>Développement web et mobile.</strong> J’utilise React, TypeScript et React Native pour construire des interfaces. Sur <a href="/projets/joblink/">JobLink</a>, une API Django REST relie l’application mobile de mise en relation et le portail web d’administration.</p>
<p><strong>Analyse des systèmes et bases de données.</strong> Je modélise les rôles, les données et les opérations d’une application. Dans <a href="/projets/cosmetic-pro/">Cosmetic Pro</a>, le suivi des produits et des stocks repose sur Java Swing, JDBC et MySQL.</p>
<p><strong>Cybersécurité et science des données.</strong> Mes travaux universitaires portent sur la confidentialité, l’intégrité et la disponibilité des données. Mon <a href="/projets/malware-detection/">projet de détection de logiciels malveillants</a> explore la classification avec Python.</p>
<p><strong>Objets connectés.</strong> Pour <a href="/projets/smartbell/">SmartBell</a>, j’ai adapté un projet open source de sonnerie scolaire qui associe une application Flutter à un contrôleur ESP32.</p>
<p><strong>Cartographie et 3D.</strong> <a href="/projets/mboa360/">Mboa360</a> permet de découvrir le patrimoine culturel camerounais grâce à une carte interactive, des visites virtuelles et des scènes 3D.</p>
<h2>Ma manière de travailler</h2>
<p>Dans une compétition académique en génie logiciel, j’ai participé à l’analyse des besoins, à la modélisation UML et au développement en équipe. Sur une application comme JobLink, cette démarche permet de distinguer ce que voit le client, ce que peut modifier le prestataire et ce que doit vérifier l’administrateur.</p>
<p>Je travaille avec Git pour suivre les modifications du code. Selon les besoins du projet, mes outils comprennent aussi Node.js et Express, Django, Laravel, PostgreSQL et MongoDB. Pour l’intégration de l’intelligence artificielle et le traitement d’images, j’ai étudié TensorFlow et OpenCV.</p>
<h2>Formation et expérience</h2>
<p><strong>2010 – 2023 · Parcours bilingue.</strong> J’ai obtenu le First School Leaving Certificate au Groupe scolaire bilingue Les Petits Génies. Au lycée bilingue de Bobongo Petit Paris, j’ai poursuivi mes études en sciences et obtenu le GCE Ordinary Level et le GCE Advanced Level avec distinction.</p>
<p>J’ai étudié le génie logiciel à l’Institut Africain d’Informatique (IAI-Cameroun) de 2023 à 2026. J’y ai obtenu un diplôme de technicien supérieur avec distinction en 2025, une licence professionnelle et le diplôme d’ingénieur des travaux en génie logiciel. En septembre 2026, j’ai terminé <strong>major de ma promotion en génie logiciel en 2026</strong>.</p>
<p>De juin à septembre 2025, chez Welldone &amp; Co Enterprise à Yaoundé, j’ai installé et configuré des systèmes informatiques, participé à la sécurité du réseau et accompagné les utilisateurs.</p>
<p><strong>Cybersécurité appliquée.</strong> De février à mai 2025, j’ai travaillé sur la classification de fichiers suspects en Python dans le cadre d’un hackathon. En janvier et février 2026, mon projet universitaire de sécurité informatique a porté sur l’analyse des risques, la rédaction de rapports techniques et la présentation de solutions. Des exercices sur Cisco et TryHackMe ont complété ces travaux.</p>
<h2>Langues et centres d’intérêt</h2>
<p>Je parle français et anglais, et j’ai un niveau intermédiaire en chinois. En dehors du développement, je consacre du temps à la lecture, à la recherche et au football. J’aime particulièrement les problèmes de logique et les projets qui demandent de travailler à plusieurs.</p>
<h2>Certifications vérifiables</h2>
<ul>${verified.map(c=>`<li><a href="${escape(c.verifyUrl)}">${escape(c.name)}</a> · ${escape(c.issuer)}</li>`).join("")}</ul>
<p><a href="/#certifications">Consulter les documents et les autres formations</a></p>
<h2>Les ${projects.length} projets du portfolio</h2>
<div class="work-list">${projects.map(p => `<article><h3><a href="${route(p)}">${escape(p.name)}</a></h3><p>${escape(p.description[0])}</p><small>${escape(p.tech.slice(0,5).join(" · "))}</small></article>`).join("")}</div>
<h2>Me retrouver</h2><p>${person.sameAs.map((u,i)=>`<a rel="me" href="${u}">${["GitHub","LinkedIn","Credly"][i]}</a>`).join(" · ")} · <a href="/#contact">Me contacter</a></p>`);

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
