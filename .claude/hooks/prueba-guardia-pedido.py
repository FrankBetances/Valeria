#!/usr/bin/env python3
"""Prueba de guardia-pedido.py: cada caso malo tiene que parar y cada caso bueno tiene que pasar."""
import json, os, subprocess, sys, tempfile

AQUI = os.path.dirname(os.path.abspath(__file__))
D = tempfile.mkdtemp()
ENV = dict(os.environ, PEDIDO_DIR=D, CLAUDE_PROJECT_DIR=D)
PED = os.path.join(D, "s1", "pedido.json")
open(os.path.join(D, "foto.png"), "w").close()
mal = 0


def corre(modo, espera, que, **e):
    global mal
    r = subprocess.run([sys.executable, os.path.join(AQUI, "guardia-pedido.py"), modo], text=True, capture_output=True,
                       input=json.dumps(dict(session_id="s1", **e)), env=ENV)
    ok = r.returncode == espera
    mal += not ok
    print("bien" if ok else "MAL ", "para " if espera else "pasa ", que)
    return r


def pedido(**k):
    p = dict(mensajes_leidos=1, lo_que_pide="Lúa reacciona a las pegatinas", donde_ocurre="la pantalla de Lúa",
             dicho_a_frank="lo hago en Lúa, no en la tableta", ejemplo="LEGO Super Mario", fuentes=["https://www.lego.com/es"],
             puntos=[dict(cita="una reacción en Lúa nuestro robot", estado="pendiente", evidencia="")])
    p.update(k)
    json.dump(p, open(PED, "w"))


EDIT = dict(tool_name="Edit", tool_input=dict(file_path="/x/a.py"))
PUSH = dict(tool_name="Bash", tool_input=dict(command="git push origin main"))
HECHO = [dict(cita="una reacción en Lúa nuestro robot", estado="cumplido", evidencia="foto.png")]

corre("trabajo", 0, "sin mensajes de Frank no estorba", **EDIT)
r = corre("mensaje", 0, "guarda el mensaje y recuerda la regla", prompt="Genera una reacción en Lúa, nuestro robot, como mi Mario LEGO")
mal += "DÓNDE" not in r.stdout
corre("mensaje", 0, "un aviso del sistema no es de Frank", prompt="<task-notification>x")
corre("trabajo", 2, "editar sin pedido", **EDIT)
corre("trabajo", 2, "encargar a un agente sin pedido", tool_name="Agent", tool_input={})
corre("trabajo", 0, "leer siempre se puede", tool_name="Bash", tool_input=dict(command="git status"))
corre("trabajo", 0, "escribir el propio pedido", tool_name="Write", tool_input=dict(file_path=PED))
pedido(); corre("trabajo", 0, "editar con pedido", **EDIT)
pedido(fuentes=[]); corre("trabajo", 2, "ejemplo sin buscar cómo funciona", **EDIT)
pedido(puntos=[dict(cita="pegatinas en la cámara de la tableta")]); corre("trabajo", 2, "cita inventada", **EDIT)
pedido(donde_ocurre=""); corre("trabajo", 2, "sin decir dónde ocurre", **EDIT)
pedido(); corre("trabajo", 2, "subir con puntos pendientes", **PUSH)
pedido(puntos=[dict(HECHO[0], evidencia="no-existe.png")]); corre("trabajo", 2, "cumplido sin evidencia", **PUSH)
pedido(); corre("trabajo", 0, "commit que dice SIN TERMINAR", tool_name="Bash", tool_input=dict(command="git commit -m 'SIN TERMINAR: a'"))
corre("trabajo", 2, "commit SIN TERMINAR y push juntos", tool_name="Bash", tool_input=dict(command="git commit -m 'SIN TERMINAR' && git push"))
corre("respuesta", 2, "decir hecho sin estarlo", last_assistant_message="Hecho, ya está en main.")
corre("respuesta", 0, "decir en la primera línea lo que falta", last_assistant_message="Falta la pantalla.\nLo demás está hecho.")
corre("respuesta", 0, "una respuesta normal", last_assistant_message="Lo miro ahora.")
pedido(puntos=HECHO); corre("trabajo", 0, "subir con todo cumplido", **PUSH)
corre("respuesta", 0, "decir hecho estándolo", last_assistant_message="Hecho.")
corre("mensaje", 0, "llega otro mensaje", prompt="y además el manual")
corre("trabajo", 2, "subir sin recoger el último mensaje", **PUSH)
print("TODO BIEN" if not mal else f"{mal} MAL")
sys.exit(bool(mal))
