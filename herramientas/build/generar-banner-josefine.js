/* Banner «Life's too short» del dueño, en post (1080x1350) e historia (1080x1920).
   Fuente: herramientas/build/fotos-banner/banner-mejorado.jpg (arte del dueño, enfocado y con algo más de contraste).
   Se recorta el texto de abajo del original (decía @JOSEFINEUTO, mal escrito) y se vuelve a escribir con @josefineauto.
   Uso: node herramientas/build/generar-banner-josefine.js
   Salida: web/kit/img/banner-josefine-post.png y banner-josefine-historia.png */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const RAIZ = path.resolve(__dirname, "../..");
const OUT = path.join(RAIZ, "web", "kit", "img");
const IMG = "data:image/jpeg;base64," + fs.readFileSync(path.join(__dirname, "fotos-banner/banner-mejorado.jpg")).toString("base64");
// Original 1670x941: la escena útil (logo + autos) va de y=0 a y=790; debajo está el texto viejo.
const CORTE = 790 / 941;

const IG = `<svg viewBox="0 0 64 64" width="64" height="64"><defs><linearGradient id="g" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#feda75"/><stop offset=".35" stop-color="#fa7e1e"/><stop offset=".6" stop-color="#d62976"/><stop offset=".8" stop-color="#962fbf"/><stop offset="1" stop-color="#4f5bd5"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g)"/><rect x="14" y="14" width="36" height="36" rx="11" fill="none" stroke="#fff" stroke-width="4.5"/><circle cx="32" cy="32" r="8.5" fill="none" stroke="#fff" stroke-width="4.5"/><circle cx="43" cy="21" r="2.8" fill="#fff"/></svg>`;

const html = (alto, bandaTop) => {
  const bandaAlto = Math.round(1080 * (941 / 1670) * CORTE); // 1080 de ancho
  const textoTop = bandaTop + bandaAlto + 10;
  return `<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@1,600;1,800&display=swap" rel="stylesheet"><style>
*{box-sizing:border-box;margin:0}
body{width:1080px;height:${alto}px;overflow:hidden;background:#140a1e}
.bg{position:absolute;inset:-60px;background:url(${IMG}) center/cover;filter:blur(38px) brightness(.55) saturate(1.2)}
.banda{position:absolute;left:0;top:${bandaTop}px;width:1080px;height:${bandaAlto}px;background:url(${IMG}) top center/1080px auto no-repeat;
  -webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 70px,#000 calc(100% - 90px),transparent 100%)}
.txt{position:absolute;left:0;right:0;top:${textoTop}px;text-align:center;color:#fff;font-family:Montserrat,sans-serif;font-style:italic}
.lema{display:flex;align-items:center;justify-content:center;gap:22px;font-weight:600;font-size:25px;letter-spacing:.22em;white-space:nowrap}
.lema i{display:block;width:48px;height:2px;background:#fff;opacity:.8}
.pais{margin-top:14px;font-weight:600;font-size:26px;letter-spacing:.5em}
.pill{display:inline-flex;align-items:center;gap:26px;margin-top:48px;padding:18px 50px 18px 24px;border-radius:60px;background:rgba(10,6,20,.75);
  border:3px solid #ff4fd8;box-shadow:0 0 22px #ff2fc8,0 0 4px #ff9ff0 inset}
.pill b{font-weight:800;font-size:38px;letter-spacing:.06em}
.pill .bar{width:3px;height:44px;background:#fff;opacity:.9}
</style></head><body><div class="bg"></div><div class="banda"></div>
<div class="txt"><div class="lema"><i></i>LIFE’S TOO SHORT TO DRIVE BORING CARS<i></i></div><div class="pais">PANAMÁ</div>
<div class="pill">${IG}<span class="bar"></span><b>GO FOLLOW @JOSEFINEAUTO</b></div></div></body></html>`;
};

(async () => {
  const b = await chromium.launch();
  for (const [nombre, alto, top] of [["post", 1350, 300], ["historia", 1920, 560]]) {
    const p = await b.newPage({ viewport: { width: 1080, height: alto }, deviceScaleFactor: 1 });
    await p.setContent(html(alto, top), { waitUntil: "networkidle" });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(OUT, `banner-josefine-${nombre}.png`) });
    await p.close();
  }
  await b.close();
  console.log("Listo →", OUT);
})();
