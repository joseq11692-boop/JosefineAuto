/* Historia «Proyectos» con llamada «Go follow @josefineauto» (1080x1920).
   Fotos y nombres de web/datos.js (PROYECTOS) y web/img/proyectos/.
   Uso: node herramientas/build/generar-historia-proyectos.js
   Salida: web/kit/img/historia-proyectos-follow.png */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const RAIZ = path.resolve(__dirname, "../..");
const OUT = path.join(RAIZ, "web", "kit", "img");
const foto = (f) => "data:image/jpeg;base64," + fs.readFileSync(path.join(RAIZ, "web/img/proyectos", f)).toString("base64");
const FIRMA = "data:image/svg+xml;base64," + fs.readFileSync(path.join(RAIZ, "web/img/logo-firma-blanco.svg")).toString("base64");
const P = [
  ["lancer-evo-vi-gsr-1999.jpg", "LANCER EVO VI GSR", "1999", "center 58%"],
  ["honda-civic-si-2008.jpg", "HONDA CIVIC Si", "2008", "center 55%"],
  ["bmw-535i-2012.jpg", "BMW 535i", "2012", "center 60%"],
];

const html = `<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@700&family=IBM+Plex+Mono:wght@500&display=swap" rel="stylesheet"><style>
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1920px;overflow:hidden;background:#14161a;color:#fff}
.top{position:absolute;top:170px;left:60px;right:60px;display:flex;justify-content:space-between;align-items:center}
.top img{height:100px}.top span{font-family:'IBM Plex Mono',monospace;font-size:26px;letter-spacing:.14em}
.fotos{position:absolute;left:0;right:0;top:320px;display:grid;gap:10px}
.fotos div{position:relative;height:400px;background-size:cover}
.fotos div:after{content:"";position:absolute;inset:0;background:linear-gradient(to top,rgba(20,22,26,.85),rgba(20,22,26,0) 45%)}
.fotos p{position:absolute;left:44px;bottom:26px;z-index:1;font-family:'Chakra Petch',sans-serif;font-size:50px;line-height:1}
.fotos p span{color:#e11d2e;margin-left:14px}
.pill{position:absolute;left:50%;transform:translateX(-50%);top:1580px;white-space:nowrap;background:#e11d2e;border-radius:60px;padding:22px 48px;
  font-family:'Chakra Petch',sans-serif;font-size:46px;letter-spacing:.04em}
.f{position:absolute;right:60px;top:1700px;display:grid;gap:8px;width:220px}.f span{display:block;height:7px;border-radius:7px}
.f span:nth-child(1){background:#3438b8;width:100%}.f span:nth-child(2){background:#fff;width:88%;margin-left:12%}
.f span:nth-child(3){background:#c8202b;width:62%;margin-left:30%}.f span:nth-child(4){background:#d9a62a;width:40%;margin-left:42%}
</style></head><body>
<div class="top"><img src="${FIRMA}" alt=""><span>PROYECTOS DE LA CASA</span></div>
<div class="fotos">${P.map(([f, n, a, pos]) => `<div style="background-image:url(${foto(f)});background-position:${pos}"><p>${n}<span>${a}</span></p></div>`).join("")}</div>
<div class="pill">GO FOLLOW @JOSEFINEAUTO</div>
<div class="f"><span></span><span></span><span></span><span></span></div>
</body></html>`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(html, { waitUntil: "networkidle" });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: path.join(OUT, "historia-proyectos-follow.png") });
  await b.close();
  console.log("Listo →", OUT);
})();
