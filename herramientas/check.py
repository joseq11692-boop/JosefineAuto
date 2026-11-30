#!/usr/bin/env python3
"""Gate de Josefine Auto: todo tiene que salir en verde antes de dar algo por hecho.

Uso:  python3 herramientas/check.py ; echo EXIT=$?
(Nunca con un pipe: el código de salida tiene que ser el de este script.)

Cada comprobación falla cerrado: si no encuentra nada que revisar, también es rojo,
para que "no encontré nada" no pueda querer decir "no miré".
"""
import json
import re
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlparse

RAIZ = Path(__file__).resolve().parent.parent
WEB = RAIZ / "web"
fallos = []


def ok(nombre, n, extra=""):
    print(f"  ✔ {nombre}: {n} revisados{extra}")


def fallo(nombre, detalle):
    fallos.append(f"{nombre}: {detalle}")
    print(f"  ✘ {nombre}: {detalle}")


def exige(nombre, n):
    if n == 0:
        fallo(nombre, "no encontró nada que revisar (falla cerrado)")
        return False
    return True


# 1. Sintaxis de todos los JS
def js():
    archivos = sorted(list(WEB.rglob("*.js")) + list((RAIZ / "herramientas/build").glob("*.js")))
    if not exige("Sintaxis JS", len(archivos)):
        return
    malos = []
    for f in archivos:
        r = subprocess.run(["node", "--check", str(f)], capture_output=True, text=True)
        if r.returncode != 0:
            malos.append(f"{f.relative_to(RAIZ)}: {r.stderr.strip().splitlines()[-1] if r.stderr.strip() else r.returncode}")
    for m in malos:
        fallo("Sintaxis JS", m)
    if not malos:
        ok("Sintaxis JS", len(archivos))


# 2. JSON válidos
def jsons():
    archivos = sorted(list(WEB.rglob("*.webmanifest")) + list(WEB.rglob("*.json")) + list(RAIZ.glob(".claude/**/*.json")))
    if not exige("JSON", len(archivos)):
        return
    malos = 0
    for f in archivos:
        try:
            json.loads(f.read_text(encoding="utf-8"))
        except Exception as e:  # noqa: BLE001
            malos += 1
            fallo("JSON", f"{f.relative_to(RAIZ)}: {e}")
    if not malos:
        ok("JSON", len(archivos))


# 3. Enlaces y recursos locales de cada HTML existen
class Refs(HTMLParser):
    def __init__(self):
        super().__init__()
        self.refs = []

    def handle_starttag(self, tag, attrs):
        for k, v in attrs:
            if k in ("src", "href") and v:
                self.refs.append(v)


def enlaces():
    paginas = sorted(p for p in WEB.rglob("*.html"))
    if not exige("Enlaces locales", len(paginas)):
        return
    total, rotos = 0, []
    for pag in paginas:
        p = Refs()
        p.feed(pag.read_text(encoding="utf-8"))
        for ref in p.refs:
            u = urlparse(ref)
            if u.scheme or ref.startswith(("#", "//", "mailto:", "tel:", "data:", "javascript:")) or "${" in ref:
                continue
            ruta = unquote(u.path)
            if not ruta:
                continue
            destino = (WEB / ruta.lstrip("/")) if ruta.startswith("/") else (pag.parent / ruta)
            if ruta.endswith("/"):
                destino = destino / "index.html"
            total += 1
            if not destino.exists():
                rotos.append(f"{pag.relative_to(RAIZ)} → {ref}")
    for r in rotos:
        fallo("Enlaces locales", r)
    if exige("Enlaces locales", total) and not rotos:
        ok("Enlaces locales", total, f" en {len(paginas)} páginas")


# 4. Guardián de idioma: en Panamá se dice "carro" o "auto", nunca "coche"
def coche():
    archivos = [f for f in list(WEB.rglob("*.html")) + list(WEB.rglob("*.js")) + list((RAIZ / "herramientas/guias").glob("*.md"))]
    if not exige("Guardián «carro, no coche»", len(archivos)):
        return
    patron = re.compile(r"\bcoches?\b", re.IGNORECASE)
    malos = []
    for f in archivos:
        for i, linea in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
            if patron.search(linea):
                malos.append(f"{f.relative_to(RAIZ)}:{i}")
    for m in malos:
        fallo("Guardián «carro, no coche»", m)
    if not malos:
        ok("Guardián «carro, no coche»", len(archivos))


# 5. Cada guía en markdown tiene su página generada
def guias():
    md = sorted((RAIZ / "herramientas/guias").glob("*.md"))
    if not exige("Guías generadas", len(md)):
        return
    faltan = [f"web/guias/{m.stem}.html" for m in md if not (WEB / "guias" / f"{m.stem}.html").exists()]
    # cada guía tiene su versión en inglés (herramientas/guias/en/ → web/en/guias/)
    faltan += [f"herramientas/guias/en/{m.name} (traducción al inglés)" for m in md if not (RAIZ / "herramientas/guias/en" / m.name).exists()]
    faltan += [f"web/en/guias/{m.stem}.html" for m in md if not (WEB / "en/guias" / f"{m.stem}.html").exists()]
    for f in faltan:
        fallo("Guías generadas", f"falta {f}: escríbela si es la traducción y ejecuta python3 herramientas/build/generar-guias.py")
    if not faltan:
        ok("Guías generadas", len(md))


# 6. La app sin conexión: todo lo que el service worker guarda existe
def service_worker():
    sw = WEB / "panel" / "sw.js"
    m = re.search(r"ARCHIVOS\s*=\s*\[(.*?)\]", sw.read_text(encoding="utf-8"), re.S)
    lista = re.findall(r'"([^"]+)"', m.group(1)) if m else []
    if not exige("Archivos de la app sin conexión", len(lista)):
        return
    faltan = [a for a in lista if a != "./" and not (WEB / "panel" / a).exists()]
    for f in faltan:
        fallo("Archivos de la app sin conexión", f"web/panel/{f} no existe")
    if not faltan:
        ok("Archivos de la app sin conexión", len(lista))


# 7. Inventario: cada carro tiene título y todas sus fotos existen
def inventario():
    script = (
        "global.window={};require(process.argv[1]);"
        "console.log(JSON.stringify({inv:window.INVENTARIO||[],pro:window.PROYECTOS||[],cfg:window.CONFIG||{}}))"
    )
    r = subprocess.run(["node", "-e", script, str(WEB / "datos.js")], capture_output=True, text=True)
    if r.returncode != 0:
        fallo("Inventario", f"datos.js no carga: {r.stderr.strip()[:200]}")
        return
    d = json.loads(r.stdout)
    carros = d["inv"] + d["pro"]
    if not exige("Inventario", len(carros)):
        return
    malos, fotos = [], 0
    for c in carros:
        nombre = c.get("titulo") or c.get("nombre") or " ".join(str(c.get(k, "")) for k in ("marca", "modelo", "anio")).strip()
        if not nombre:
            malos.append(f"carro sin nombre: {json.dumps(c)[:80]}")
        for f in c.get("fotos", []) + ([c["foto"]] if c.get("foto") else []):
            fotos += 1
            if not (WEB / f).exists():
                malos.append(f"{nombre}: falta web/{f}")
    if not re.fullmatch(r"507\d{8}", d["cfg"].get("whatsapp", "")):
        malos.append(f"CONFIG.whatsapp no es un número de Panamá válido: {d['cfg'].get('whatsapp')!r}")
    for m in malos:
        fallo("Inventario", m)
    if not malos:
        ok("Inventario", len(carros), f" carros y proyectos, {fotos} fotos")


# 8. Guardián de dominio: la web vive en https://josefineauto.com/ (nada de rutas de github.io)
def dominio():
    archivos = [f for d in (WEB, RAIZ / "companion") for f in d.rglob("*")
                if f.suffix in (".html", ".xml", ".txt", ".js", ".json", ".webmanifest")]
    if not exige("Guardián de dominio", len(archivos)):
        return
    # también nada cargado por http:// (rompe el candado HTTPS en el navegador)
    patron = re.compile(
        r"github\.io/JosefineAuto|[\"'(]/JosefineAuto/"
        r"|\b(src|srcset|action|poster|data)\s*=\s*[\"']?\s*http://"      # recursos de la página
        r"|<link\b[^>]*\bhref\s*=\s*[\"']?\s*http://"                  # hojas de estilo, iconos
        r"|url\(\s*[\"']?\s*http://|@import\s+[\"']?http://|fetch\(\s*[\"']http://"
        r"|\"(url|src|icon|start_url)\"\s*:\s*\"http://",
        re.IGNORECASE,
    )
    malos = [f"{f.relative_to(RAIZ)}:{i}" for f in archivos
             for i, l in enumerate(f.read_text(encoding="utf-8").splitlines(), 1) if patron.search(l)]
    for m in malos:
        fallo("Guardián de dominio", f"{m} usa la dirección vieja o http://; usa https://josefineauto.com/ o rutas relativas")
    if not malos:
        ok("Guardián de dominio", len(archivos))


# 9. Contador de visitas: cada página pública lleva el beacon de Cloudflare Web Analytics (DUENO-10).
#    El panel (app privada del dueño, funciona sin conexión) no lo lleva a propósito.
def visitas():
    paginas = [f for f in WEB.rglob("*.html") if "panel" not in f.relative_to(WEB).parts]
    if not exige("Contador de visitas", len(paginas)):
        return
    malos = [str(f.relative_to(RAIZ)) for f in paginas
             if f.read_text(encoding="utf-8").count("static.cloudflareinsights.com/beacon.min.js") != 1]
    for m in malos:
        fallo("Contador de visitas", f"{m} no lleva el beacon de Cloudflare (o lo lleva repetido)")
    if not malos:
        ok("Contador de visitas", len(paginas))


# 10. La copia empaquetada de la web en la guía (companion/web.html) tiene que coincidir con web/.
#     Se quedó desfasada sin que nadie lo notara (2026-10-14). Arreglo: python3 herramientas/build/empaquetar-web.py
def copia_web():
    import importlib.util
    spec = importlib.util.spec_from_file_location("empaquetar_web", RAIZ / "herramientas/build/empaquetar-web.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    if mod.destino.read_text(encoding="utf-8") != mod.construir():
        fallo("Copia de la web en la guía", "companion/web.html no coincide con web/; corre python3 herramientas/build/empaquetar-web.py")
    else:
        ok("Copia de la web en la guía", 1)


# 11. En la web pública se dice "auto", no "carro" (N16). Solo el texto visible: clases, ids y rutas pueden seguir con "carro".
def auto_no_carro():
    import importlib.util
    spec = importlib.util.spec_from_file_location("idioma_auto", RAIZ / "herramientas/build/idioma_auto.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    archivos = [WEB / "index.html", WEB / "404.html", WEB / "app.js", WEB / "datos.js", WEB / "guias.js"] + sorted((WEB / "guias").glob("*.html")) + sorted((RAIZ / "herramientas/guias").glob("*.md"))
    if not exige("Guardián «auto, no carro» (web)", len(archivos)):
        return
    malos = []
    for f in archivos:
        s = f.read_text(encoding="utf-8")
        if mod.convertir(str(f), s) != s:
            malos.append(str(f.relative_to(RAIZ)))
    for m in malos:
        fallo("Guardián «auto, no carro» (web)", f"{m} dice «carro»; corre python3 herramientas/build/idioma_auto.py {m}")
    if not malos:
        ok("Guardián «auto, no carro» (web)", len(archivos))


# 12. Versión en inglés (web/en/): cada texto de datos.js que se ve en la web tiene su traducción en en/en.js
def ingles():
    script = (
        "global.window={};require(process.argv[1]);require(process.argv[2]);"
        "console.log(JSON.stringify({inv:window.INVENTARIO||[],pro:window.PROYECTOS||[],esc:window.ESCENA||[],bus:window.BUSCANDO||[],en:window.EN||{}}))"
    )
    r = subprocess.run(["node", "-e", script, str(WEB / "datos.js"), str(WEB / "en/en.js")], capture_output=True, text=True)
    if r.returncode != 0:
        fallo("Versión en inglés", f"datos.js o en/en.js no cargan: {r.stderr.strip()[:200]}")
        return
    d = json.loads(r.stdout)
    en, malos = d["en"], []
    autos, palabras = en.get("autos", {}), en.get("palabras", {})
    for c in d["inv"]:
        for campo in ("destacado", "defectos"):
            if c.get(campo) and not autos.get(c.get("id"), {}).get(campo):
                malos.append(f"{c.get('id')}: falta «{campo}» en inglés en web/en/en.js")
        for campo in ("motor", "transmision", "estado"):
            v = c.get(campo)
            # Sin traducir = tiene una palabra en minúscula que no es término técnico (Turbo, AWD, 4x4, V8…)
            if v and v not in palabras and re.search(r"(?<![A-Z])[a-záéíóúñ]{4,}", re.sub(r"\b(Turbo|Twin|AWD|SkyActiv)\b", "", v)):
                malos.append(f"{c.get('id')}: «{v}» sin traducir en EN.palabras (web/en/en.js)")
    for p in d["pro"]:
        if p.get("estado") and p["estado"] not in palabras:
            malos.append(f"proyecto {p.get('nombre')}: estado «{p['estado']}» sin traducir")
    for b in d["bus"]:
        if b.get("nota") and b["nota"] not in palabras:
            malos.append(f"BUSCANDO {b.get('modelo')}: nota «{b['nota']}» sin traducir")
    for p in d["pro"]:
        if p.get("descripcion") and p.get("nombre") not in en.get("proyectos", {}):
            malos.append(f"proyecto «{p.get('nombre')}» sin texto en EN.proyectos (web/en/en.js)")
    for e in d["esc"]:
        if e.get("titulo") not in en.get("escena", {}):
            malos.append(f"evento «{e.get('titulo')}» sin texto en EN.escena (web/en/en.js)")
    for m in malos:
        fallo("Versión en inglés", m)
    if not malos:
        ok("Versión en inglés", len(d["inv"]) + len(d["pro"]) + len(d["esc"]))


# 13. Kit: un post «En venta» no puede ser de un auto ya vendido o retirado de la web
def kit_vendidos():
    script = "global.window={};require(process.argv[1]);console.log(JSON.stringify(window.INVENTARIO||[]))"
    r = subprocess.run(["node", "-e", script, str(WEB / "datos.js")], capture_output=True, text=True)
    if r.returncode != 0:
        fallo("Kit al día", f"datos.js no carga: {r.stderr.strip()[:200]}")
        return
    inv = json.loads(r.stdout)
    disponibles = {f"{c.get('marca')} {c.get('modelo')} {c.get('anio')}".lower() for c in inv if c.get("estado") != "vendido"}
    kit = (WEB / "kit/index.html").read_text(encoding="utf-8")
    posts = re.findall(r'semana:\s*"([^"]*)",\s*titulo:\s*"([^"]*)"', kit)
    if not exige("Kit al día", len(posts)):
        return
    malos = []
    for semana, titulo in posts:
        if "en venta" in semana.lower() and not any(titulo.lower().startswith(d) for d in disponibles):
            malos.append(f"el post «{titulo}» dice «{semana}» pero ese auto ya no está disponible en la web: márcalo «VENDIDO · ya no publicar»")
    for m in malos:
        fallo("Kit al día", m)
    if not malos:
        ok("Kit al día", len(posts))


def main():
    print("Gate Josefine Auto")
    for paso in (js, jsons, enlaces, coche, guias, service_worker, inventario, dominio, visitas, copia_web, auto_no_carro, ingles, kit_vendidos):
        try:
            paso()
        except Exception as e:  # noqa: BLE001  (si una comprobación revienta, el gate falla cerrado)
            fallo(paso.__name__, f"la comprobación no pudo ejecutarse: {e}")
    if fallos:
        print(f"ROJO: {len(fallos)} fallo(s)")
        return 1
    print("VERDE")
    return 0


if __name__ == "__main__":
    sys.exit(main())
