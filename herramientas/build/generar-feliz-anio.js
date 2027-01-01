/* «Feliz año 2027» de Josefine Auto, en post (1080x1350) e historia (1080x1920).
   Fotos: los tres proyectos de la casa (web/img/proyectos/, pedido del dueño: «pon mis proyectos»).
   Uso: node herramientas/build/generar-feliz-anio.js
   Salida: web/kit/img/feliz-anio-2027-post.png y -historia.png */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const RAIZ = path.resolve(__dirname, "../..");
const OUT = path.join(RAIZ, "web", "kit", "img");
const foto = (f) => "data:image/jpeg;base64," + fs.readFileSync(path.join(RAIZ, "web/img/proyectos", f)).toString("base64");
const P = [["lancer-evo-vi-gsr-1999.jpg", "50% 79%;background-size:1700px auto", "LANCER EVO VI GSR", "1999"], ["honda-civic-si-2008.jpg", "center 84%", "HONDA CIVIC Si", "2008"], ["bmw-535i-2012.jpg", "center 44%", "BMW 535i", "2012"]];
const FIRMA = "data:image/svg+xml;base64," + fs.readFileSync(path.join(RAIZ, "web/img/logo-firma-blanco.svg")).toString("base64");

// Chispas doradas y de la bandera, fijas (misma imagen en cada corrida).
const chispas = (h) => {
  let s = "", x = 7;
  const r = () => ((x = (x * 9301 + 49297) % 233280) / 233280);
  const col = ["#d9a62a", "#fff", "#e11d2e", "#3438b8", "#d9a62a"];
  for (let i = 0; i < 70; i++) {
    const t = 2 + r() * 7;
    s += `<i style="left:${(r() * 1080) | 0}px;top:${(r() * h * 0.42) | 0}px;width:${t}px;height:${t}px;background:${col[i % 5]};opacity:${(0.5 + r() * 0.5).toFixed(2)}"></i>`;
  }
  return s;
};

const html = (h) => `<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@700&family=IBM+Plex+Mono:wght@500&family=Inter:wght@500&display=swap" rel="stylesheet"><style>
*{box-sizing:border-box;margin:0}
body{width:1080px;height:${h}px;overflow:hidden;background:#14161a;color:#fff;position:relative}
.bg{position:absolute;left:0;right:0;top:${h === 1920 ? 900 : 650}px;display:grid;gap:8px}
.bg div{position:relative;height:${h === 1920 ? 240 : 195}px;background-size:cover}
.bg div:after{content:"";position:absolute;inset:0;background:linear-gradient(to top,rgba(20,22,26,.7),rgba(20,22,26,0) 40%)}
.bg p{position:absolute;left:40px;bottom:14px;z-index:1;font-family:'Chakra Petch',sans-serif;font-size:34px;line-height:1}.bg p span{color:#d9a62a;margin-left:10px}
i{position:absolute;border-radius:50%;box-shadow:0 0 12px currentColor}
.top{position:absolute;top:${h === 1920 ? 190 : 60}px;left:70px;right:70px;display:flex;justify-content:space-between;align-items:center}
.top img{height:${h === 1920 ? 110 : 90}px}.top span{font-family:'IBM Plex Mono',monospace;font-size:26px;letter-spacing:.14em}
.t{position:absolute;left:70px;right:70px;top:${h === 1920 ? 330 : 170}px}
.t p{font-family:'Chakra Petch',sans-serif;font-size:${h === 1920 ? 140 : 110}px;line-height:.92;text-transform:uppercase}
.t b{display:block;font-family:'Chakra Petch',sans-serif;font-size:${h === 1920 ? 240 : 190}px;line-height:.9;color:#d9a62a;letter-spacing:.02em}
.f{display:grid;gap:9px;width:300px;margin:22px 0}.f span{display:block;height:8px;border-radius:8px}
.f span:nth-child(1){background:#3438b8;width:100%}.f span:nth-child(2){background:#fff;width:88%;margin-left:12%}
.f span:nth-child(3){background:#c8202b;width:62%;margin-left:30%}.f span:nth-child(4){background:#d9a62a;width:40%;margin-left:42%}
.t small{font-family:Inter,sans-serif;font-size:34px;line-height:1.3;opacity:.92}
.pie{position:absolute;bottom:${h === 1920 ? 200 : 56}px;left:70px;right:70px;display:flex;justify-content:space-between;font-family:'IBM Plex Mono',monospace;font-size:26px;letter-spacing:.08em}
</style></head><body>
<div class="bg">${P.map(([f, pos, n, a]) => `<div style="background-image:url(${foto(f)});background-position:${pos}"><p>${n}<span>${a}</span></p></div>`).join("")}</div>${chispas(h)}
<div class="top"><img src="${FIRMA}" alt=""></div>
<div class="t"><p>Feliz año</p><b>2027</b><div class="f"><span></span><span></span><span></span><span></span></div>
<small>Gracias por seguir nuestros proyectos.<br>Les deseamos lo mejor en este próximo año.</small></div>
<div class="pie"><span>@josefineauto</span><span>JOSEFINEAUTO.COM</span></div>
</body></html>`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  for (const [h, n] of [[1350, "post"], [1920, "historia"]]) {
    await p.setViewportSize({ width: 1080, height: h });
    await p.setContent(html(h), { waitUntil: "networkidle" });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(OUT, `feliz-anio-2027-${n}.png`) });
  }
  await b.close();
  console.log("Listo →", OUT);
})();
