#!/usr/bin/env python3
"""guardia-pedido.py · obliga a hacer lo que Frank ha pedido y no otra cosa (orden de Frank, 2/1/2027).

Por qué existe: pidió que Lúa reaccionara al ponerla encima de pegatinas, como su LEGO Super Mario. Se programó otra
cosa, en la cámara de la tableta, sin decírselo antes y sin mirar cómo funciona el juguete del ejemplo, y se entregó
como si fuera lo pedido.

Un solo fichero para los cuatro momentos (el primer argumento):
  mensaje    UserPromptSubmit  guarda el mensaje de Frank palabra por palabra y recuerda la regla
  trabajo    PreToolUse        sin PEDIDO escrito no se edita, no se encarga a un agente, no se hace commit ni push
  respuesta  Stop              no deja decir «hecho» con puntos del pedido sin cumplir
  ver        (a mano)          enseña qué falta

El PEDIDO es un JSON fuera del repositorio (mensajes de Frank: no se suben). La ruta la da el propio aviso:
  {"mensajes_leidos": 3,
   "lo_que_pide": "en una frase",
   "donde_ocurre": "el aparato o la pantalla exacta donde se ve",
   "dicho_a_frank": "la frase que se le ha escrito con lo entendido y dónde ocurre",
   "ejemplo": "ninguno, o qué ejemplo puso",
   "fuentes": ["https://…"],            (obligatorias si puso un ejemplo: cómo funciona de verdad)
   "puntos": [{"cita": "palabras literales de Frank", "estado": "pendiente|cumplido|no cumplido",
               "evidencia": "ruta de un fichero que existe"}]}
Las citas se comparan con los mensajes guardados: no se pueden inventar ni cambiar.
"""
import json
import os
import re
import sys
import tempfile
import unicodedata

AVISO = """REGLA DEL PEDIDO (Frank, 2/1/2027): se hace lo que él ha pedido, no lo más fácil ni algo parecido.
1. Antes de tocar nada, dile en una línea qué entiendes y DÓNDE va a ocurrir (qué aparato, qué pantalla). Si su mensaje admite dos lecturas, pregúntale.
2. Si pone un ejemplo (un juguete, una app, unas fotos), mira las fotos y busca primero cómo funciona de verdad.
3. Si te desvías o algo no sale, va en la primera línea de la respuesta. Nunca se entrega otra cosa como si fuera la pedida.
4. Lo que ya está hecho no se borra: se integra.
Pedido de esta sesión: {ruta} · mensajes guardados: {n}. Actualízalo con este mensaje (formato en .claude/hooks/guardia-pedido.py)."""

AJENO = re.compile(r"^\s*(<(task-notification|agent-message|cross-session|system|wake|webhook)|\[SYSTEM NOTIFICATION)", re.I)
ENTREGA = re.compile(r"\b(hech[oa]s?|terminad[oa]s?|list[oa]s?|entregad[oa]s?|complet[oa]s?|acabad[oa]s?|cumplid[oa]s?|ya está en main|subid[oa]s? a main)\b", re.I)
ADMITE = re.compile(r"(no está (terminad|hech|complet|list)|falta|no cumplid|sin terminar|pendiente|todavía no|no he)", re.I)


def llano(s):
    s = unicodedata.normalize("NFKD", str(s)).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def carpeta(sesion):
    base = os.environ.get("PEDIDO_DIR") or os.path.join(tempfile.gettempdir(), "pedido-frank")
    d = os.path.join(base, re.sub(r"[^\w-]", "_", sesion or "sin-sesion"))
    os.makedirs(d, mode=0o700, exist_ok=True)
    return d


def leer(ruta, si_no):
    try:
        with open(ruta, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return si_no
    except ValueError:
        return {"_roto": True}


def fallos(p, mensajes, entrega, raiz):
    """Lo que le falta al pedido. `entrega`: commit, push o decir «hecho»."""
    if p is None:
        return ["no hay PEDIDO escrito"]
    if not isinstance(p, dict) or p.get("_roto"):
        return ["el PEDIDO no es un JSON válido"]
    f = []
    for campo in ("lo_que_pide", "donde_ocurre", "dicho_a_frank", "ejemplo"):
        if len(str(p.get(campo, "")).strip()) < 4:
            f.append(f"falta «{campo}»")
    if llano(p.get("ejemplo", "")) not in ("ninguno", "no hay", "") and not any(
            re.match(r"https?://\S+\.\S+", str(u)) for u in p.get("fuentes") or []):
        f.append("Frank puso un ejemplo y no hay ninguna fuente de cómo funciona")
    todo = [llano(m) for m in mensajes]
    puntos = p.get("puntos") or []
    if not puntos:
        f.append("no hay puntos con las palabras de Frank")
    for i, x in enumerate(puntos, 1):
        cita = llano(x.get("cita", ""))
        if len(cita) < 8 or not any(cita in m for m in todo):
            f.append(f"punto {i}: la cita no está en los mensajes de Frank")
        if entrega:
            if x.get("estado") != "cumplido":
                f.append(f"punto {i} sin cumplir: {str(x.get('cita', ''))[:80]}")
            else:
                ev = str(x.get("evidencia", "")).strip()
                if not ev or not os.path.exists(os.path.join(raiz, ev)):
                    f.append(f"punto {i}: «cumplido» sin una evidencia que exista")
    if p.get("mensajes_leidos") != len(mensajes):
        f.append(f"el PEDIDO no recoge el último mensaje (mensajes_leidos debe ser {len(mensajes)})")
    return f


def es_entrega(orden):
    return bool(re.search(r"\bgit\b[^|;&\n]*\b(commit|push|merge)\b|\bgh\b[^|;&\n]*\b(merge|merges)\b", orden))


def main():
    modo = sys.argv[1] if len(sys.argv) > 1 else "ver"
    try:
        e = json.load(sys.stdin) if modo != "ver" else {"session_id": sys.argv[2] if len(sys.argv) > 2 else ""}
    except ValueError:
        e = {}
    d = carpeta(e.get("session_id"))
    f_msj, f_ped = os.path.join(d, "mensajes.json"), os.path.join(d, "pedido.json")
    mensajes = leer(f_msj, [])
    mensajes = mensajes if isinstance(mensajes, list) else []
    raiz = os.environ.get("CLAUDE_PROJECT_DIR") or e.get("cwd") or os.getcwd()

    if modo == "mensaje":
        texto = e.get("prompt") or ""
        if AJENO.match(texto) or not texto.strip():
            return 0
        mensajes.append(texto)
        with open(f_msj, "w", encoding="utf-8") as f:
            json.dump(mensajes, f, ensure_ascii=False)
        print(AVISO.format(ruta=f_ped, n=len(mensajes)))
        return 0

    if not mensajes and modo != "ver":
        return 0  # nadie ha pedido nada en esta sesión (tarea programada, por ejemplo)
    p = leer(f_ped, None)

    if modo == "trabajo":
        h, arg = e.get("tool_name", ""), e.get("tool_input") or {}
        ruta = str(arg.get("file_path") or arg.get("notebook_path") or "")
        if h in ("Edit", "Write", "NotebookEdit"):
            if os.path.abspath(ruta or ".") == os.path.abspath(f_ped):
                return 0
            entrega = False
        elif h in ("Agent", "Task"):
            entrega = False
        elif h == "Bash" and es_entrega(str(arg.get("command", ""))):
            entrega = True
        else:
            return 0  # leer, buscar y probar se puede siempre
        mal = fallos(p, mensajes, entrega, raiz)
        # Un commit parcial vale si el mensaje lo dice; un push o una mezcla, no.
        orden = str(arg.get("command", ""))
        if entrega and re.search(r"SIN TERMINAR", orden) and not re.search(r"\b(push|merges?)\b", orden):
            mal = [x for x in mal if " sin cumplir: " not in x and "sin una evidencia" not in x]
        if mal:
            print("PARADO por la regla del pedido. " + "; ".join(mal) + f".\nEscribe o corrige {f_ped}", file=sys.stderr)
            return 2
        return 0

    if modo == "respuesta":
        if e.get("stop_hook_active"):
            return 0
        texto = e.get("last_assistant_message") or ""
        if not ENTREGA.search(texto):
            return 0
        mal = fallos(p, mensajes, True, raiz)
        if mal and not ADMITE.search(texto.strip().split("\n")[0]):
            print("PARADO: das algo por hecho y el pedido de Frank no está cumplido. " + "; ".join(mal) +
                  ". Cúmplelo, o di en la PRIMERA línea qué falta.", file=sys.stderr)
            return 2
        return 0

    print("\n".join(fallos(p, mensajes, True, raiz)) or "pedido cumplido")
    return 0


if __name__ == "__main__":
    sys.exit(main())
