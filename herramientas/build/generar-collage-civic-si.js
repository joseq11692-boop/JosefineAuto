/* Collage «Civic Si»: tres Civic Si (negro, plata y blanco) en post 1080x1350 e historia 1080x1920.
   Fotos del dueño en herramientas/build/fotos-civic-si/ (ya giradas según su EXIF). No se ven placas de los Si.
   Uso: node herramientas/build/generar-collage-civic-si.js
   Salida: web/kit/img/collage-civic-si-post.png y collage-civic-si-historia.png */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const RAIZ = path.resolve(__dirname, "../..");
const OUT = path.join(RAIZ, "web", "kit", "img");
const img = (f) => "data:image/jpeg;base64," + fs.readFileSync(path.join(__dirname, "fotos-civic-si", f)).toString("base64");
const NP = img("negro-plata.jpg"), BL = img("blanco.jpg");
const FIRMA = "data:image/svg+xml;base64," + fs.readFileSync(path.join(RAIZ, "web/img/logo-firma-blanco.svg")).toString("base64");

const html = (alto) => {
  const h = alto === 1920;
  return `<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@700&family=IBM+Plex+Mono:wght@500&display=swap" rel="stylesheet"><style>
*{box-sizing:border-box;margin:0}
body{width:1080px;height:${alto}px;overflow:hidden;background:#14161a;color:#fff}
.a,.b{position:absolute;left:0;width:1080px;background-size:1080px auto;background-repeat:no-repeat}
.a{background-image:url(${NP});top:${h ? 330 : 140}px;height:${h ? 560 : 480}px;background-position:0 -${h ? 540 : 585}px}
.b{background-image:url(${BL});top:${h ? 898 : 628}px;height:${h ? 560 : 450}px;background-position:0 -${h ? 520 : 575}px}
.top{position:absolute;top:${h ? 190 : 34}px;left:60px;right:60px;display:flex;justify-content:space-between;align-items:center}
.top img{height:${h ? 110 : 70}px;filter:drop-shadow(0 2px 8px rgba(0,0,0,.6))}
.top span{font-family:'IBM Plex Mono',monospace;font-size:24px;letter-spacing:.12em;text-shadow:0 2px 8px rgba(0,0,0,.7)}
.t{position:absolute;left:70px;right:70px;bottom:${h ? 200 : 30}px}
h1{font-family:'Chakra Petch',sans-serif;font-size:${h ? 124 : 96}px;line-height:.95;text-transform:uppercase}
h1 em{font-style:normal;color:#e11d2e;text-transform:none}
.f{display:grid;gap:8px;width:260px;margin:${h ? '24px 0 26px' : '14px 0 18px'}}.f span{display:block;height:7px;border-radius:7px}
.f span:nth-child(1){background:#3438b8;width:100%}.f span:nth-child(2){background:#fff;width:88%;margin-left:12%}
.f span:nth-child(3){background:#c8202b;width:62%;margin-left:30%}.f span:nth-child(4){background:#d9a62a;width:40%;margin-left:42%}
.chips{display:flex;gap:12px;flex-wrap:wrap}
.chips span{font-family:'IBM Plex Mono',monospace;font-size:28px;border:2px solid rgba(255,255,255,.7);border-radius:99px;padding:9px 24px}
</style></head><body>
<div class="a"></div><div class="b"></div>
<div class="top"><img src="${FIRMA}" alt=""><span>CAR CULTURE</span></div>
<div class="t"><h1>Civic <em>Si</em></h1><div class="f"><span></span><span></span><span></span><span></span></div>
<div class="chips"><span>Negro</span><span>Plata</span><span>Blanco</span><span>@josefineauto</span></div></div>
</body></html>`;
};

(async () => {
  const b = await chromium.launch();
  for (const [nombre, alto] of [["post", 1350], ["historia", 1920]]) {
    const p = await b.newPage({ viewport: { width: 1080, height: alto } });
    await p.setContent(html(alto), { waitUntil: "networkidle" });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(OUT, `collage-civic-si-${nombre}.png`) });
    await p.close();
  }
  await b.close();
  console.log("Listo →", OUT);
})();
