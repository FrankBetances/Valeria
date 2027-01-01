// Tiras de las caras REALES de Lúa para la pantallita de las pegatinas vivas.
// Se compila contra core/ de lua-firmware (scripts/build-lua-caras.sh): la cara sale de
// mandar al aparato el mismo opcode que manda la app y pintar lo que él pintaría.
//
// Cada tira son 10 fotogramas de 240×240, uno al lado del otro, a 10 por segundo. Sin el
// anillo de la concesión: es el reloj del permiso, no la cara.
#include <cstdio>
#include <string>
#include <vector>

#include "lua/device.h"
#include "lua/protocol_generated.h"
#include "lua/renderer.h"
#include "png.h"

using namespace lua;

namespace {

struct Cara {
  const char* id;  // id de LUA_OFFICIAL_FACES (src/steam/engine/LuaLink.ts)
  uint8_t op;
  uint16_t param;
};

const Cara kFaces[] = {
    {"neutra", LUA_OP_IDLE, 0},
    {"atenta", LUA_OP_PHASE, 0},
    {"animo", LUA_OP_PHASE, 1},
    {"lo_dijo", LUA_OP_CELEBRATE, 0},
    {"nivel", LUA_OP_CELEBRATE, 1},
    {"impulso", LUA_OP_VERDICT, 1},
    {"calma", LUA_OP_VERDICT, 2},
    {"exito", LUA_OP_CELEBRATE, 2},
    {"alegria", LUA_OP_AFFECT, 0},
    {"amor", LUA_OP_AFFECT, 1},
    {"gratitud", LUA_OP_AFFECT, 2},
    {"tranquilidad", LUA_OP_AFFECT, 3},
    {"esperanza", LUA_OP_AFFECT, 4},
    {"orgullo", LUA_OP_AFFECT, 5},
    {"inspiracion", LUA_OP_AFFECT, 6},
    {"diversion", LUA_OP_AFFECT, 7},
    {"dormida", LUA_OP_RELAX, 20},
    {"antojo", LUA_OP_MOOD, LUA_MOOD_CRAVING},
    {"ronroneo", LUA_OP_MOOD, LUA_MOOD_PURRING},
    {"comiendo", LUA_OP_MOOD, LUA_MOOD_EATING},
    {"celebrando", LUA_OP_MOOD, LUA_MOOD_CELEBRATING},
};

const int kFrames = 10;
const uint32_t kStepMs = 100;

bool send(Device& d, uint8_t op, uint16_t param, uint32_t now) {
  const uint8_t f[4] = {(uint8_t)LUA_PROTOCOL_VERSION, op, (uint8_t)(param & 0xFF), (uint8_t)(param >> 8)};
  return d.onCtrl(f, sizeof(f), now);
}

}  // namespace

int main(int argc, char** argv) {
  if (argc != 2) {
    fprintf(stderr, "uso: build-lua-caras <carpeta de salida>\n");
    return 2;
  }
  const std::string dir = argv[1];
  for (const Cara& face : kFaces) {
    FullFramebuffer fb(kPanelRound);
    Device d;
    purgeParticles();
    d.begin(0);
    send(d, LUA_OP_GRANT, 60, 0);  // solo visual, como la app
    send(d, face.op, face.param, 0);

    const int w = kScreenW * kFrames;
    std::vector<uint8_t> strip((size_t)w * kScreenH * 3, 0);
    uint32_t now = 0, since = 0;
    Expression expr = d.expression();
    for (int i = 0; i < kFrames; i++) {
      while (now < (uint32_t)i * kStepMs) {
        now += 20;
        d.tick(now);
      }
      if (d.expression() == kExprAsleep && face.op != LUA_OP_RELAX) {
        fprintf(stderr, "%s: el aparato no ha aceptado la orden\n", face.id);
        return 1;
      }
      // Lo mismo que Device::render, sin el anillo. El reloj de la cara cuenta desde la
      // orden (t = 0); las que son de un pase vuelven solas a su siguiente y se sigue desde ahí.
      if (d.expression() != expr) {
        expr = d.expression();
        since = now;
      }
      renderPanel(fb, expr, now - since, -1, d.panel());
      const std::vector<uint8_t> rgb = luasim::rgb565ToRgb(fb.px, kScreenW * kScreenH);
      for (int y = 0; y < kScreenH; y++) {
        std::copy(rgb.begin() + (size_t)y * kScreenW * 3, rgb.begin() + (size_t)(y + 1) * kScreenW * 3,
                  strip.begin() + ((size_t)y * w + (size_t)i * kScreenW) * 3);
      }
    }
    const std::string path = dir + "/" + face.id + ".png";
    if (!luasim::writePng(path, strip, w, kScreenH)) {
      fprintf(stderr, "no se pudo escribir %s\n", path.c_str());
      return 1;
    }
    printf("· %s\n", path.c_str());
  }
  return 0;
}
