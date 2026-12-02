/* Historia de «Vendido» (1080x1920) para cualquier auto de la web, agradeciendo a los clientes. Sin precio ni datos del comprador.
   Uso: node herramientas/build/generar-vendido-historia.js <id-del-auto> "<Marca>" "<Modelo>" <año> [n.º de foto] [posición de la foto]
   Ej.: node herramientas/build/generar-vendido-historia.js geely-coolray-2026 Geely Coolray 2026 4 "center 45%"
   Salida: web/kit/img/vendido-<id>-historia.png */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const RAIZ = path.resolve(__dirname, "../..");
const [id, marca, modelo, anio, n = "1", pos = "center 60%"] = process.argv.slice(2);
if (!id || !marca || !modelo || !anio) { console.error("Faltan datos. Mira el «Uso» al principio del archivo."); process.exit(1); }
const foto = "data:image/jpeg;base64," + fs.readFileSync(path.join(RAIZ, "web/img/carros", id, `${String(n).padStart(2, "0")}.jpg`)).toString("base64");
const FIRMA = "data:image/svg+xml;base64," + fs.readFileSync(path.join(RAIZ, "web/img/logo-firma-blanco.svg")).toString("base64");
const CSS = `*{box-sizing:border-box;margin:0}body{width:1080px;height:1920px;font-family:Inter,sans-serif;overflow:hidden;background:#14161a;color:#fff}
.s{position:relative;width:1080px;height:1920px;overflow:hidden}
h1{font-family:'Chakra Petch',sans-serif;font-weight:700;text-transform:uppercase;line-height:.98;font-size:104px}h1 em{font-style:normal;color:#e11d2e}
.top{position:absolute;top:60px;left:70px}.top img{height:92px}
.foto{position:absolute;left:0;right:0;top:300px;height:900px;background-size:cover}
.txt{position:absolute;left:70px;right:70px;bottom:300px;display:grid;gap:22px}
.tag{justify-self:start;background:#1F8A4C;font-family:'Chakra Petch',sans-serif;font-weight:700;font-size:44px;letter-spacing:.08em;padding:12px 34px;border-radius:14px;text-transform:uppercase}
.f{display:grid;gap:9px;width:300px}.f span{display:block;height:7px;border-radius:7px}
.f span:nth-child(1){background:#3438b8}.f span:nth-child(2){background:#fff;width:88%;margin-left:12%}
.f span:nth-child(3){background:#c8202b;width:62%;margin-left:30%}.f span:nth-child(4){background:#d9a62a;width:40%;margin-left:42%}
.pie{position:absolute;bottom:200px;left:70px;right:70px;display:flex;justify-content:space-between;font-family:'IBM Plex Mono',monospace;font-size:26px;letter-spacing:.08em;opacity:.85}`;
const HTML = `<div class="s"><div class="foto" style="background-image:url('${foto}');background-position:${pos}"></div><div class="top"><img src="${FIRMA}"></div>
<div class="txt"><span class="tag">Vendido</span><h1>${marca}<br><em>${modelo}</em> ${anio}</h1><div class="f"><span></span><span></span><span></span><span></span></div>
<p style="font-size:52px;font-weight:600;line-height:1.25">Gracias por su confianza</p>
<p style="font-size:38px;line-height:1.35;opacity:.9">A nuestros clientes: gracias por elegir Josefine Auto. ¿Buscas el tuyo? Escríbenos al DM.</p></div>
<div class="pie"><span>@josefineauto</span><span>JOSEFINEAUTO.COM</span></div></div>`;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, ignoreHTTPSErrors: true });
  await p.setContent(`<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@700&family=Inter:wght@400;600&family=IBM+Plex+Mono:wght@500&display=swap" rel="stylesheet"><style>${CSS}</style></head><body>${HTML}</body></html>`, { waitUntil: "networkidle" });
  await p.evaluate(() => document.fonts.ready);
  const out = path.join(RAIZ, "web/kit/img", `vendido-${id}-historia.png`);
  await p.screenshot({ path: out });
  await b.close();
  console.log(out);
})();
