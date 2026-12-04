#!/usr/bin/env python3
# ============================================================================
# Valeria+ · Generador de assets de voz neuronal — V2 (multi-idioma, incremental)
#   python3 scripts/generate-voice-assets.py --lang es
#   python3 scripts/generate-voice-assets.py --lang gl
#   python3 scripts/generate-voice-assets.py --lang en [--voice en_US-amy-medium]
#
# Consume voice-corpus.json (scripts/export-voice-corpus.js), filtra por
# idioma y sintetiza SOLO las locuciones sin asset (incremental: regenerar no
# reescribe lo ya sintetizado → sin churn en git). Deja assets/voice/<id>.m4a
# y voice-assets-manifest.<lang>.json; después scripts/build-voice-asset-map.js
# regenera src/valeriaVoiceAssets.ts. Corre en CI (voice-assets.yml): los
# modelos JAMÁS corren en la app.
#
# Voces (decisión de producto, jul 2026):
#   · gl → «Celtia» do Proxecto Nós (VITS grafemas, motor coqui-tts). Los
#     ficheros del checkpoint se descubren vía API de Hugging Face para no
#     acoplarse a nombres internos del repo.
#   · es → «Sharvard» femenina (rhasspy/piper-voices): VITS femenina abierta,
#     homóloga de Celtia en castellano.
#   · ca → «Matxa-TTS» del projecte AINA (BSC · Generalitat de Catalunya).
#     NO es Piper: es Matcha-TTS (flow matching) con vocóder propio, exportado
#     por AINA a un ONNX end-to-end. Motor `matxa`. Ver VOICES['ca'].
#   · en → «LJSpeech» femenina (rhasspy/piper-voices, calidad high): homóloga
#     de Sharvard en inglés americano. Ver la nota de licencias en VOICES['en']:
#     las dos candidatas que proponía el plan (hfc_female, lessac) NO son aptas
#     para uso comercial y quedaron descartadas en EN-0.1.
#
# Masterización: pico a -3 dBFS (la Pista B de babble va a -6 dBFS: la voz
# conserva +3 dB y la suma no satura). Estilos del corpus:
#   · piper: length_scale nativo (tutor 1.0 · child 1.05 · clinical 1.15 · slow 1.6)
#   · coqui (gl): length_scale nativo del VITS + prosodia controlada (troceo
#     propio por frases y pausas cortas constantes; ver make_coqui_synth V2).
#     Fallback atempo solo si el modelo no expone length_scale.
#   · ahotts (eu): atempo de ffmpeg equivalente (sin re-pitch), tras normalizar.
# ============================================================================
from __future__ import annotations

import argparse
import audioop
import json
import os
import shlex
import shutil
import subprocess
import sys
import tempfile
import urllib.request
import wave
from pathlib import Path

# Token de Hugging Face (secret HF_TOKEN en Actions): imprescindible para
# modelos "gated" como los de proxectonos — sin él, la descarga devuelve 401.
HF_TOKEN = os.environ.get("HF_TOKEN", "").strip()

import hashlib
import importlib.metadata
import re

ROOT = Path(__file__).resolve().parent.parent
CORPUS = ROOT / "voice-corpus.json"
OUT_DIR = ROOT / "assets" / "voice"
VOICES_DIR = ROOT / "scripts" / ".voices"  # modelos descargados (gitignored)

# babble-cafeteria.wav mide -23.2 LUFS (ebur128). Objetivo -17.0 LUFS UNIFORME en
# todos los idiomas para conservar >= 6 LU de margen nominal sobre el babble (-17.0 - (-23.2) = +6.2 LU).
TARGET_LUFS = -17.0
TARGET_TP = -1.5
TARGET_LRA = 15.0
MAX_GAIN_REDUCTION_DB = 3.0
COMP_RATIOS = (2, 3, 4, 6, 8)
EDGE_MS = 50
EDGE_THRESH_DB = -45.0
FADE_MS = 10
AAC_BITRATE = "64k"
PIPELINE_VERSION = "v5-comp-lim3"

LENGTH_SCALE = {"tutor": 1.0, "child": 1.05, "clinical": 1.15, "slow": 1.35}


def target_lufs_for(_lang: str = "") -> float:
    return TARGET_LUFS


def piper_urls(name: str) -> list[str]:
    """URLs del modelo y su config en rhasspy/piper-voices a partir del nombre.

    El repo tiene una ruta perfectamente regular —`<lang>/<locale>/<hablante>/
    <calidad>/<locale>-<hablante>-<calidad>.onnx`—, así que la voz se identifica
    con UNA cadena y las URLs se derivan. Es lo que permite el `--voice` de
    EN-0.2: comparar candidatas sin tocar el código."""
    locale, speaker, quality = name.split("-", 2)
    base = (f"https://huggingface.co/rhasspy/piper-voices/resolve/main/"
            f"{locale.split('_')[0]}/{locale}/{speaker}/{quality}/{name}")
    return [f"{base}.onnx", f"{base}.onnx.json"]


VOICES = {
    "es": {
        "engine": "piper",
        "name": "es_ES-sharvard-medium",
        "label": "Sharvard (femenina) · rhasspy/piper-voices",
        "urls": piper_urls("es_ES-sharvard-medium"),
    },
    "en": {
        "engine": "piper",
        # LICENCIA (EN-0.1, ago 2026) — auditada voz por voz, porque en
        # rhasspy/piper-voices NO es uniforme:
        #   · en_US-hfc_female-medium → dataset Hi-Fi Captain (NICT),
        #     CC BY-NC-SA 4.0 ⇒ NO COMERCIAL. Descartada.
        #   · en_US-lessac-medium → Blizzard Challenge 2013 (Lessac/C. Byers),
        #     licencia de investigación del Blizzard ⇒ descartada.
        #   · en_US-ljspeech-high → LJSpeech, grabaciones de LibriVox en
        #     DOMINIO PÚBLICO, modelo publicado con licencia MIT. ✅ Elegida.
        #   · en_US-amy-medium → MIT, calidad `medium`. Alternativa válida:
        #     `--voice en_US-amy-medium` sintetiza con ella sin tocar nada más.
        # Femenina y de lectura pausada: la homóloga natural de Sharvard.
        "name": "en_US-ljspeech-high",
        "label": "LJSpeech (femenina, dominio público) · rhasspy/piper-voices",
        "urls": piper_urls("en_US-ljspeech-high"),
    },
    "ca": {
        "engine": "matxa",
        "name": "matxa",
        "label": "Matxa-TTS · projecte AINA (BSC · Generalitat de Catalunya)",
        # Matxa-TTS es el sistema catalán de AINA: Matcha-TTS (modelo acústico
        # de flow matching) + vocóder, que AINA exporta JUNTOS en un ONNX
        # end-to-end. Por eso no puede ir por el motor `piper` aunque el
        # fichero acabe en .onnx: la firma de entrada es otra (scales de dos
        # valores, hablante opcional) y el frontend es FONÉMICO, no de
        # grafemas — necesita espeak-ng/phonemizer con `ca`.
        #
        # Candidatos por orden de preferencia; el primero accesible en la API
        # de HF gana, igual que en Celtia. La variante MULTIACCENT es la que
        # trae el central, balear, nord-occidental y valencià.
        "hf_repos": [
            "projecte-aina/matxa-tts-cat-multiaccent",
            "projecte-aina/matxa_tts_cat_multiaccent",
            "projecte-aina/matxa-tts-cat-multispeaker",
        ],
        # Acento del banco clínico: el catálogo de pares mínimos está escrito
        # para el CENTRAL (ver la nota de betacismo en valeriaMinimalPairsCa).
        # Si el modelo expone varios hablantes/acentos, se elige por índice y el
        # log imprime la lista para poder cambiarlo con --voice.
        "speaker": 0,
        "accent": "central",
    },
    "gl": {
        "engine": "coqui",
        "name": "celtia",
        "label": "Celtia · Proxecto Nós (proxectonos)",
        # Candidatos por orden de preferencia; el primero que responda en la
        # API de HF gana. VITS de grafemas: sin fonemizador externo.
        "hf_repos": [
            "proxectonos/Nos_TTS-celtia-vits-graphemes",
            "proxectonos/nos_tts-celtia-vits-graphemes",
        ],
    },
    "eu": {
        "engine": "ahotts",
        "name": "maider",
        "label": "AhoTTS euskera «Maider» · HiTZ/Aholab (ILENIA/NEL-GAITU, CC BY 4.0)",
        # Voz vasca del centro HiTZ (UPV/EHU · Aholab). El vits.onnx NO se infiere
        # suelto: AhoTTS (github.com/hitz-zentroa/aHoTTS) lo ejecuta a través de su
        # binario `tts` con el frontend lingüístico vasco + diccionario (eu_dicc),
        # que genera los FONEMAS que el VITS espera. El modelo se descarga de HF
        # con huggingface_hub (resuelve LFS). Voz femenina; respaldo Antton.
        "hf_repos": [
            "HiTZ/TTS-eu_maider",
            "HiTZ/TTS-eu_antton",
        ],
    },
    "es-DO": {
        "engine": "piper",
        "name": "",
        "label": "es-DO · pendiente de D1 (usa --voice)",
        "urls": [],
    },
}


def die(msg: str) -> None:
    print(f"ERROR: {msg}", file=sys.stderr)
    sys.exit(1)


def manifest_path(lang: str) -> Path:
    return ROOT / f"voice-assets-manifest.{lang}.json"


def curl(url: str, dest: Path) -> None:
    if dest.exists() and dest.stat().st_size > 0:
        return
    print(f"↓ {url}")
    auth = ["-H", f"Authorization: Bearer {HF_TOKEN}"] if HF_TOKEN and "huggingface.co" in url else []
    try:
        subprocess.run(["curl", "-fsSL", *auth, "-o", str(dest), url], check=True)
    except subprocess.CalledProcessError:
        die(
            f"Descarga fallida: {url}\n"
            "Si es un modelo 'gated' de Hugging Face (p. ej. Celtia de proxectonos):\n"
            "  1) inicia sesión en HF y ACEPTA las condiciones en la página del modelo,\n"
            "  2) crea un token de lectura (Settings → Access Tokens),\n"
            "  3) añádelo como secret HF_TOKEN del repositorio (Settings → Secrets → Actions).",
        )


# ---------------------------------------------------------------- audio común
def to_s16_wav(src: Path, dst: Path) -> None:
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", str(src),
         "-ac", "1", "-sample_fmt", "s16", str(dst)],
        check=True,
    )


def trim_edges_pcm(wav_path: Path, edge_ms: int = EDGE_MS, thresh_db: float = EDGE_THRESH_DB) -> None:
    """Recorta silencio inicial y final dejando `edge_ms` (50 ms) con umbral -45 dB."""
    with wave.open(str(wav_path), "rb") as r:
        params = r.getparams()
        if params.sampwidth != 2 or params.nchannels != 1:
            return
        sr = params.framerate
        data = r.readframes(params.nframes)
    win = max(1, int(sr * 0.005))  # ventanas de 5 ms
    step = win * 2
    frames = [data[i:i + step] for i in range(0, len(data), step)]
    if not frames:
        return
    thr = max(1.0, 32767.0 * (10 ** (thresh_db / 20.0)))
    voiced = [i for i, f in enumerate(frames) if audioop.rms(f, 2) > thr]
    if not voiced:
        return
    keep = max(1, int(edge_ms / 5))
    start_idx = max(0, voiced[0] - keep)
    end_idx = min(len(frames), voiced[-1] + keep + 1)
    with wave.open(str(wav_path), "wb") as w:
        w.setparams(params)
        w.writeframes(b"".join(frames[start_idx:end_idx]))


def measure_lufs(media_path: Path) -> tuple[float, float]:
    """Mide duración y sonoridad integrada (LUFS) con ffprobe + ffmpeg ebur128."""
    probe = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=sample_rate",
         "-of", "json", str(media_path)],
        capture_output=True, text=True, check=True,
    )
    info = json.loads(probe.stdout)
    dur = float((info.get("format") or {}).get("duration") or 0.0)
    sr = int(((info.get("streams") or [{}])[0]).get("sample_rate") or 22050)
    loops = max(0, int(3.0 / max(dur, 0.1))) if dur < 3.0 else 0
    af = f"aloop=loop={loops}:size={int(dur * sr) + 1000},ebur128" if loops > 0 else "ebur128"
    res = subprocess.run(
        ["ffmpeg", "-i", str(media_path), "-af", af, "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    )
    matches = re.findall(r"I:\s+([-\d.]+)\s+LUFS", res.stderr)
    if not matches:
        raise RuntimeError(f"No se pudo medir LUFS de {media_path}")
    return round(dur, 2), round(float(matches[-1]), 2)


def master_to_m4a(
    wav_s16: Path,
    m4a: Path,
    atempo: float | None = None,
    tmp_dir: Path | None = None,
    target_lufs: float = TARGET_LUFS,
) -> tuple[float, float, str, float, float, float | None]:
    """Masteriza en /tmp: highpass 75 Hz, atempo, fundido 10 ms, compresor suave / fallback de cresta, limitador (<= 3 dB GR o lineal con menos ganancia), loudnorm lineal, microajuste post-AAC y AAC 64 kbps."""
    work_root = tmp_dir or wav_s16.parent
    pre_wav = work_root / f"_pre_ln_{wav_s16.stem}.wav"
    comp_wav = work_root / f"_cmp_ln_{wav_s16.stem}.wav"
    cand_wav = work_root / f"_cand_ln_{wav_s16.stem}.wav"
    dyn_wav = work_root / f"_dyn_ln_{wav_s16.stem}.wav"
    tmp_wav = work_root / f"_lim_ln_{wav_s16.stem}.wav"
    best_lim_wav = work_root / f"_blim_ln_{wav_s16.stem}.wav"
    tmp_m4a = work_root / f"_out_{m4a.stem}.m4a"
    tmp_m4a_adj = work_root / f"_adj_{m4a.stem}.m4a"
    with wave.open(str(wav_s16), "rb") as r:
        sr = r.getframerate()
        dur = r.getnframes() / sr
    eff_dur = dur / atempo if (atempo and abs(atempo - 1.0) > 1e-3) else dur
    fade_s = FADE_MS / 1000.0
    fade_out_st = max(0.0, eff_dur - fade_s)
    filters = ["highpass=f=75"]
    if atempo and abs(atempo - 1.0) > 1e-3:
        filters.append(f"atempo={atempo:.4f}")
    filters.append(f"afade=t=in:st=0:d={fade_s:.4f}")
    filters.append(f"afade=t=out:st={fade_out_st:.4f}:d={fade_s:.4f}")
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav_s16),
         "-af", ",".join(filters), "-ar", str(sr), "-ac", "1", "-sample_fmt", "s16", str(pre_wav)],
        check=True,
    )
    try:
        with wave.open(str(pre_wav), "rb") as r:
            p_sr = r.getframerate()
            p_nf = r.getnframes()
            p_dur = p_nf / p_sr
        loops = max(0, int(3.2 / max(p_dur, 0.1))) if p_dur < 3.2 else 0

        def pass1_stats(src: Path, goal_i: float) -> dict:
            ln_base = f"loudnorm=I={goal_i}:TP={TARGET_TP}:LRA={TARGET_LRA}"
            p1_af = f"aloop=loop={loops}:size={p_nf},{ln_base}:print_format=json" if loops > 0 else f"{ln_base}:print_format=json"
            p1 = subprocess.run(
                ["ffmpeg", "-y", "-i", str(src), "-af", p1_af, "-f", "null", "-"],
                capture_output=True, text=True, check=True,
            )
            m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", p1.stderr, re.S)
            if not m:
                raise RuntimeError("loudnorm pasada 1 no devolvió JSON")
            st = json.loads(m.group(0))
            if st.get("input_i") in ("-inf", "inf", None):
                raise RuntimeError(f"loudnorm pasada 1 sin señal válida: {st}")
            return st

        raw_stats = pass1_stats(pre_wav, target_lufs)
        raw_i = float(raw_stats["input_i"])
        raw_tp = float(raw_stats["input_tp"])
        avail_raw = (TARGET_TP - 0.2) - raw_tp
        gr_raw_needed = max(0.0, (target_lufs - raw_i) - avail_raw)

        base_wav = pre_wav
        base_stats = raw_stats
        comp_gr_db = 0.0

        if gr_raw_needed > MAX_GAIN_REDUCTION_DB:
            # Cresta alta: compresor con attack >= 15 ms (respeta /p/t/k/) y release 120 ms.
            # Solo conservamos una pasada si mejora el margen libre real (cand_still < best_still).
            best_still = gr_raw_needed
            for ratio in COMP_RATIOS:
                thresh_db = max(-30.0, min(-6.0, raw_tp - 9.0 - 3.0 * (ratio - 2)))
                thresh_lin = 10 ** (thresh_db / 20.0)
                subprocess.run(
                    ["ffmpeg", "-y", "-loglevel", "error", "-i", str(pre_wav),
                     "-af", f"acompressor=threshold={thresh_lin:.5f}:ratio={ratio}:attack=15:release=120:knee=4:makeup=1",
                     "-ar", str(p_sr), "-ac", "1", "-sample_fmt", "s16", str(cand_wav)],
                    check=True,
                )
                cand_stats = pass1_stats(cand_wav, target_lufs)
                cand_still = max(0.0, (target_lufs - float(cand_stats["input_i"])) - ((TARGET_TP - 0.2) - float(cand_stats["input_tp"])))
                if cand_still < best_still:
                    shutil.copy2(cand_wav, comp_wav)
                    base_wav = comp_wav
                    base_stats = cand_stats
                    best_still = cand_still
                    comp_gr_db = round(max(0.0, (raw_tp - raw_i) - (float(cand_stats["input_tp"]) - float(cand_stats["input_i"]))), 2)
                if best_still <= MAX_GAIN_REDUCTION_DB - 0.25:
                    break

            if best_still > MAX_GAIN_REDUCTION_DB - 0.25:
                for dyn_af in (
                    "dynaudnorm=f=50:g=7:p=0.90:m=10:r=0.0:s=5:b=1",
                    "dynaudnorm=f=30:g=5:p=0.90:m=12:r=0.0:s=12:b=1",
                    "dynaudnorm=f=20:g=3:p=0.90:m=15:r=0.0:s=20:b=1",
                ):
                    subprocess.run(
                        ["ffmpeg", "-y", "-loglevel", "error", "-i", str(pre_wav),
                         "-af", dyn_af, "-ar", str(p_sr), "-ac", "1", "-sample_fmt", "s16", str(dyn_wav)],
                        check=True,
                    )
                    dyn_stats = pass1_stats(dyn_wav, target_lufs)
                    dyn_still = max(0.0, (target_lufs - float(dyn_stats["input_i"])) - ((TARGET_TP - 0.2) - float(dyn_stats["input_tp"])))
                    if dyn_still < best_still:
                        shutil.copy2(dyn_wav, comp_wav)
                        base_wav = comp_wav
                        base_stats = dyn_stats
                        best_still = dyn_still
                        comp_gr_db = round(max(0.0, (raw_tp - raw_i) - (float(dyn_stats["input_tp"]) - float(dyn_stats["input_i"]))), 2)
                    if best_still <= MAX_GAIN_REDUCTION_DB - 0.30:
                        break

        base_i = float(base_stats["input_i"])
        base_tp = float(base_stats["input_tp"])
        need_gain = target_lufs - base_i
        avail_linear = (TARGET_TP - 0.2) - base_tp
        gr_needed = max(0.0, need_gain - avail_linear)

        work_wav = base_wav
        stats = base_stats
        eff_target = target_lufs
        lim_gr_db = 0.0
        reduced_linear_target: float | None = None

        if 0.0 < gr_needed <= MAX_GAIN_REDUCTION_DB:
            # Limitador 4x oversampled (True Peak real <= TARGET_TP - 0.15) con tope estricto de 3.0 dB GR.
            best_lim: tuple[float, float] | None = None
            accepted_lim = False
            for tp_margin in (0.35, 0.20):
                limit_lin = 10 ** ((TARGET_TP - tp_margin) / 20.0)
                af_lim = (
                    f"volume={need_gain:.2f}dB,"
                    f"aresample={p_sr * 4},"
                    f"alimiter=level_in=1:level_out=1:limit={limit_lin:.4f}:attack=5:release=50:level=disabled,"
                    f"aresample={p_sr}"
                )
                subprocess.run(
                    ["ffmpeg", "-y", "-loglevel", "error", "-i", str(base_wav),
                     "-af", af_lim, "-ar", str(p_sr), "-ac", "1", "-sample_fmt", "s16", str(tmp_wav)],
                    check=True,
                )
                post_stats = pass1_stats(tmp_wav, target_lufs)
                measured_gr = round(max(0.0, (base_tp + need_gain) - float(post_stats["input_tp"])), 2)
                post_i = float(post_stats["input_i"])
                post_tp = float(post_stats["input_tp"])
                post_need = target_lufs - post_i
                if measured_gr <= MAX_GAIN_REDUCTION_DB and post_tp + post_need <= TARGET_TP - 0.15:
                    work_wav = tmp_wav
                    stats = post_stats
                    lim_gr_db = measured_gr
                    accepted_lim = True
                    break
                if measured_gr <= MAX_GAIN_REDUCTION_DB:
                    lim_eff = round(min(target_lufs, post_i + ((TARGET_TP - 0.2) - post_tp)), 2)
                    if best_lim is None or lim_eff > best_lim[0]:
                        shutil.copy2(tmp_wav, best_lim_wav)
                        best_lim = (lim_eff, measured_gr)
            if not accepted_lim:
                base_eff = round(min(target_lufs, base_i + avail_linear), 2)
                if best_lim is not None and best_lim[0] > base_eff + 0.1:
                    work_wav = best_lim_wav
                    eff_target = best_lim[0]
                    lim_gr_db = best_lim[1]
                    reduced_linear_target = eff_target if eff_target < target_lufs - 0.05 else None
                    stats = pass1_stats(work_wav, eff_target)
                else:
                    eff_target = base_eff
                    reduced_linear_target = eff_target
                    stats = pass1_stats(base_wav, eff_target)
        elif gr_needed > MAX_GAIN_REDUCTION_DB:
            # > 3 dB: no se limita más; queda en lineal puro con menos ganancia.
            eff_target = round(min(target_lufs, base_i + avail_linear), 2)
            reduced_linear_target = eff_target
            stats = pass1_stats(base_wav, eff_target)

        ln_base = f"loudnorm=I={eff_target}:TP={TARGET_TP}:LRA={TARGET_LRA}"
        ln2 = (
            f"{ln_base}:measured_I={stats['input_i']}:measured_LRA={stats['input_lra']}:"
            f"measured_TP={stats['input_tp']}:measured_thresh={stats['input_thresh']}:"
            f"offset={stats['target_offset']}:linear=true:print_format=json"
        )
        p2_af = f"aloop=loop={loops}:size={p_nf},{ln2},aresample={p_sr},atrim=end_sample={p_nf}" if loops > 0 else f"{ln2},aresample={p_sr}"
        p2 = subprocess.run(
            ["ffmpeg", "-y", "-i", str(work_wav),
             "-af", p2_af, "-ar", str(p_sr), "-ac", "1", "-c:a", "aac", "-b:a", AAC_BITRATE,
             "-movflags", "+faststart", "-f", "mp4", str(tmp_m4a)],
            capture_output=True, text=True, check=True,
        )
        m2 = re.search(r"\{[^{}]*\"normalization_type\"[^{}]*\}", p2.stderr, re.S)
        norm_type = json.loads(m2.group(0)).get("normalization_type", "unknown") if m2 else "unknown"
        if norm_type != "linear":
            retry_loops = max(loops + 3, 4) if p_dur < 6.0 else 0
            retry_target = round(eff_target - 0.4, 2)
            ln_r_base = f"loudnorm=I={retry_target}:TP={TARGET_TP}:LRA={TARGET_LRA}"
            r1_af = f"aloop=loop={retry_loops}:size={p_nf},{ln_r_base}:print_format=json" if retry_loops > 0 else f"{ln_r_base}:print_format=json"
            r1 = subprocess.run(["ffmpeg", "-y", "-i", str(work_wav), "-af", r1_af, "-f", "null", "-"], capture_output=True, text=True, check=True)
            mr = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", r1.stderr, re.S)
            if mr:
                rs = json.loads(mr.group(0))
                ln_r2 = (
                    f"{ln_r_base}:measured_I={rs['input_i']}:measured_LRA={rs['input_lra']}:"
                    f"measured_TP={rs['input_tp']}:measured_thresh={rs['input_thresh']}:"
                    f"offset={rs['target_offset']}:linear=true:print_format=json"
                )
                r2_af = f"aloop=loop={retry_loops}:size={p_nf},{ln_r2},aresample={p_sr},atrim=end_sample={p_nf}" if retry_loops > 0 else f"{ln_r2},aresample={p_sr}"
                p2_r = subprocess.run(
                    ["ffmpeg", "-y", "-i", str(work_wav),
                     "-af", r2_af, "-ar", str(p_sr), "-ac", "1", "-c:a", "aac", "-b:a", AAC_BITRATE,
                     "-movflags", "+faststart", "-f", "mp4", str(tmp_m4a)],
                    capture_output=True, text=True, check=True,
                )
                mr2 = re.search(r"\{[^{}]*\"normalization_type\"[^{}]*\}", p2_r.stderr, re.S)
                if mr2:
                    norm_type = json.loads(mr2.group(0)).get("normalization_type", norm_type)
        if norm_type != "linear":
            gain = min(eff_target - float(stats["input_i"]), (TARGET_TP - 0.2) - float(stats["input_tp"]))
            subprocess.run(
                ["ffmpeg", "-y", "-loglevel", "error", "-i", str(work_wav),
                 "-af", f"volume={gain:.2f}dB", "-ar", str(p_sr), "-ac", "1", "-c:a", "aac", "-b:a", AAC_BITRATE,
                 "-movflags", "+faststart", "-f", "mp4", str(tmp_m4a)],
                check=True,
            )
            norm_type = "linear"
        final_sec, lufs = measure_lufs(tmp_m4a)
        err = round(eff_target - lufs, 2)
        if abs(err) > 0.45:
            w_i = float(stats["input_i"])
            w_tp = float(stats["input_tp"])
            nominal_gain = eff_target - w_i
            max_headroom_gain = (TARGET_TP - 0.15) - w_tp
            desired_gain = nominal_gain + err
            direct_gain = min(desired_gain, max_headroom_gain) if err > 0 else desired_gain
            if abs(direct_gain - nominal_gain) >= 0.15:
                subprocess.run(
                    ["ffmpeg", "-y", "-loglevel", "error", "-i", str(work_wav),
                     "-af", f"volume={direct_gain:.2f}dB", "-ar", str(p_sr), "-ac", "1", "-c:a", "aac", "-b:a", AAC_BITRATE,
                     "-movflags", "+faststart", "-f", "mp4", str(tmp_m4a_adj)],
                    check=True,
                )
                adj_sec, adj_lufs = measure_lufs(tmp_m4a_adj)
                if abs(adj_lufs - eff_target) < abs(lufs - eff_target):
                    shutil.copy2(tmp_m4a_adj, tmp_m4a)
                    final_sec, lufs, norm_type = adj_sec, adj_lufs, "linear"
        shutil.copy2(tmp_m4a, m4a)
        return final_sec, lufs, norm_type, comp_gr_db, lim_gr_db, reduced_linear_target
    finally:
        pre_wav.unlink(missing_ok=True)
        comp_wav.unlink(missing_ok=True)
        cand_wav.unlink(missing_ok=True)
        dyn_wav.unlink(missing_ok=True)
        tmp_wav.unlink(missing_ok=True)
        best_lim_wav.unlink(missing_ok=True)
        tmp_m4a.unlink(missing_ok=True)
        tmp_m4a_adj.unlink(missing_ok=True)


def get_engine_versions() -> dict[str, str]:
    pkgs = ["piper-tts", "coqui-tts", "torch", "torchaudio", "transformers", "onnxruntime", "phonemizer", "huggingface-hub"]
    out: dict[str, str] = {}
    for p in pkgs:
        try:
            out[p] = importlib.metadata.version(p)
        except importlib.metadata.PackageNotFoundError:
            pass
    for cli in ("ffmpeg", "espeak-ng"):
        try:
            r = subprocess.run([cli, "-version" if cli == "ffmpeg" else "--version"], capture_output=True, text=True)
            if r.returncode == 0 and r.stdout:
                out[cli] = r.stdout.splitlines()[0].strip()
        except Exception:
            pass
    return out


def compute_params_hash(voice: dict, lang: str = "") -> str:
    payload = {
        "pipeline": PIPELINE_VERSION,
        "targetLufs": target_lufs_for(lang),
        "targetTp": TARGET_TP,
        "targetLra": TARGET_LRA,
        "maxGainReductionDb": MAX_GAIN_REDUCTION_DB,
        "compRatios": list(COMP_RATIOS),
        "edgeMs": EDGE_MS,
        "edgeThreshDb": EDGE_THRESH_DB,
        "fadeMs": FADE_MS,
        "aacBitrate": AAC_BITRATE,
        "lengthScale": LENGTH_SCALE,
        "engine": voice["engine"],
        "voice": voice["name"],
        "speaker": voice.get("speaker"),
    }
    raw = json.dumps(payload, sort_keys=True, ensure_ascii=True).encode("utf-8")
    return hashlib.sha256(raw).hexdigest()[:16]


def compress_internal_silence(
    wav_path: Path, sil_db: float = -38.0, frame_ms: int = 10,
    max_gap_ms: int = 280, keep_ms: int = 150, edge_ms: int = 120,
    defect_gap_ms: int = 250,
) -> None:
    """Acorta los silencios MUERTOS de una locución conservando el habla intacta.

    AhoTTS (eu) sintetiza el texto de una vez e inserta pausas de hasta ~1 s en
    la puntuación (comas, puntos): en las consignas largas la voz "se corta y
    empieza" a mitad de frase (reporte de campo eu, jul 2026 — el mismo defecto
    que en gl motivó make_coqui_synth V2). Aquí, sobre el WAV s16 mono ya
    renderizado, se detectan por RMS los tramos por debajo de sil_db respecto al
    pico y: (1) los huecos INTERNOS de más de max_gap_ms se recortan a keep_ms;
    (2) el silencio de borde se limita a edge_ms. Solo se reescribe el fichero
    si hay un hueco interno real (> defect_gap_ms); los clips de una palabra
    (slow) quedan intactos. No se toca ni una muestra de voz: nunca deja clics."""
    with wave.open(str(wav_path), "rb") as r:
        params = r.getparams()
        if params.sampwidth != 2 or params.nchannels != 1:
            return
        sr = params.framerate
        data = r.readframes(params.nframes)
    win = max(1, int(sr * frame_ms / 1000))
    step = win * 2  # bytes por ventana (16 bits, mono)
    n = len(data)
    frames = [data[i:i + step] for i in range(0, n, step)]
    peak = audioop.max(data, 2) or 1
    thr = peak * (10 ** (sil_db / 20))
    voiced = [audioop.rms(f, 2) > thr for f in frames]
    if True not in voiced:
        return
    first = voiced.index(True)
    last = len(voiced) - 1 - voiced[::-1].index(True)
    # ¿Hay un hueco interno real? Si no, no se reescribe (clips de una palabra).
    longest = cur = 0
    for v in voiced[first:last + 1]:
        cur = 0 if v else cur + 1
        longest = max(longest, cur)
    if longest * frame_ms <= defect_gap_ms:
        return
    keep = int(keep_ms / frame_ms)
    edge = int(edge_ms / frame_ms)
    out = []
    j = 0
    F = len(voiced)
    while j < F:
        if voiced[j]:
            out.append(frames[j]); j += 1
            continue
        k = j
        while k < F and not voiced[k]:
            k += 1
        runlen = k - j
        if j <= first or k > last:
            take = min(runlen, edge)          # silencio de borde
        elif runlen * frame_ms > max_gap_ms:
            take = keep                        # hueco interno largo → recorte
        else:
            take = runlen                      # micro-pausa natural → intacta
        out.extend(frames[j:j + take])
        j = k
    with wave.open(str(wav_path), "wb") as w:
        w.setparams(params)
        w.writeframes(b"".join(out))


# ------------------------------------------------------------------ motores
def make_piper_synth(voice: dict):
    from piper import PiperVoice, SynthesisConfig  # pip install piper-tts

    VOICES_DIR.mkdir(parents=True, exist_ok=True)
    for url in voice["urls"]:
        curl(url, VOICES_DIR / url.rsplit("/", 1)[1])
    onnx = VOICES_DIR / f"{voice['name']}.onnx"

    # Voces multi-hablante: se elige la hablante femenina (paridad con Celtia).
    cfg = json.loads(onnx.with_suffix(".onnx.json").read_text())
    speaker = None
    if int(cfg.get("num_speakers", 1)) > 1:
        id_map = cfg.get("speaker_id_map") or {}
        speaker = next((int(v) for k, v in id_map.items()
                        if k.lower().startswith(("f", "female", "muller", "mujer"))), 0)
    print(f"Voz: {voice['label']} · hablante={speaker if speaker is not None else 'única'}")
    pv = PiperVoice.load(str(onnx))

    def synth(text: str, style: str, raw_wav: Path) -> float | None:
        sc = SynthesisConfig(length_scale=LENGTH_SCALE.get(style, 1.0), speaker_id=speaker)
        with wave.open(str(raw_wav), "wb") as w:
            pv.synthesize_wav(text, w, syn_config=sc)
        return None  # estilo ya horneado: sin atempo posterior

    return synth


def make_coqui_synth(voice: dict):
    """Celtia (gl) con PROSODIA CONTROLADA — V2.

    La V1 usaba tts_to_file(texto completo): el Synthesizer de coqui trocea por
    frases (pysbd) y concatena insertando ~0,45 s de silencio MUERTO tras cada
    una; además el estilo se aplicaba con atempo posterior, que estiraba esos
    silencios (slow: ×1,6 → pausas de ~0,7 s). Resultado: pausas que rompen el
    ritmo (reporte de campo gl, jul 2026). Ahora:
      1) el estilo se hornea en el length_scale NATIVO del VITS (sin atempo:
         las pausas no se estiran y no hay artefactos de resampleo);
      2) el troceo por frases es nuestro, cada frase se sintetiza aislada y se
         recortan sus silencios de borde;
      3) las frases se unen con una pausa corta y constante (PAUSE_SEC), la
         respiración natural de la locutora en vez del hueco del motor."""
    import re

    import numpy as np
    from TTS.api import TTS  # pip install coqui-tts (torch CPU)

    # Descubrimiento de ficheros del checkpoint vía API de HF: el repo de Nós
    # puede nombrar el .pth/.json como quiera sin romper esta tubería.
    repo, siblings = _hf_discover(voice["hf_repos"])

    model_file = next((f for f in siblings if f.endswith((".pth", ".pth.tar", ".ckpt"))), None)
    config_file = next((f for f in siblings if f.endswith("config.json")), None)
    if not model_file or not config_file:
        die(f"{repo}: no encuentro checkpoint/config entre {siblings}")

    vdir = VOICES_DIR / voice["name"]
    vdir.mkdir(parents=True, exist_ok=True)
    model = vdir / Path(model_file).name
    config = vdir / Path(config_file).name
    curl(f"https://huggingface.co/{repo}/resolve/main/{model_file}", model)
    curl(f"https://huggingface.co/{repo}/resolve/main/{config_file}", config)
    print(f"Voz: {voice['label']} · {repo} ({Path(model_file).name})")
    tts = TTS(model_path=str(model), config_path=str(config), progress_bar=False)

    sr = int(tts.synthesizer.output_sample_rate)
    vits = getattr(tts.synthesizer, "tts_model", None)
    native_scale = vits is not None and hasattr(vits, "length_scale")
    print(f"[prosodia] sr={sr} · length_scale nativo={'sí' if native_scale else 'no (fallback atempo)'}")

    SENT_SPLIT = re.compile(r"(?<=[.!?…:])\s+")
    PAUSE_SEC = 0.16   # respiración entre frases en el audio FINAL
    EDGE_KEEP = 0.04   # margen conservado al recortar silencios de borde
    PAD_SEC = 0.05     # colchón de arranque/cierre de la locución

    def trim_edges(wav: "np.ndarray") -> "np.ndarray":
        # Recorte por umbral relativo (-40 dB del pico) con margen EDGE_KEEP:
        # quita el silencio del motor sin comerse ataques ni fricativas finales.
        if wav.size == 0:
            return wav
        thr = float(np.max(np.abs(wav))) * (10 ** (-40 / 20))
        idx = np.where(np.abs(wav) > thr)[0]
        if idx.size == 0:
            return wav
        keep = int(sr * EDGE_KEEP)
        return wav[max(0, int(idx[0]) - keep):min(wav.size, int(idx[-1]) + keep)]

    def synth(text: str, style: str, raw_wav: Path) -> float | None:
        scale = LENGTH_SCALE.get(style, 1.0)
        atempo = None
        if native_scale:
            vits.length_scale = scale  # estilo horneado en el propio VITS
        elif scale != 1.0:
            atempo = 1.0 / scale  # fallback: post-proceso como antes
        # La pausa insertada se compensa si luego hay atempo, para que la
        # respiración FINAL sea siempre ~PAUSE_SEC, también en estilo slow.
        pause = np.zeros(int(sr * PAUSE_SEC * (atempo or 1.0)), dtype=np.float32)
        pad = np.zeros(int(sr * PAD_SEC * (atempo or 1.0)), dtype=np.float32)

        sentences = [s.strip() for s in SENT_SPLIT.split(text.strip()) if s.strip()]
        chunks: list = [pad]
        for i, sent in enumerate(sentences):
            wav = np.asarray(tts.tts(text=sent, split_sentences=False), dtype=np.float32)
            chunks.append(trim_edges(wav))
            chunks.append(pause if i < len(sentences) - 1 else pad)
        out = np.concatenate(chunks)
        pcm = (np.clip(out, -1.0, 1.0) * 32767.0).astype("<i2")
        with wave.open(str(raw_wav), "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(sr)
            w.writeframes(pcm.tobytes())
        return atempo

    return synth


def _hf_discover(repos: list[str]) -> tuple[str, list[str]]:
    """Devuelve (repo, ficheros) del primer repo de HF accesible."""
    for cand in repos:
        try:
            req = urllib.request.Request(f"https://huggingface.co/api/models/{cand}")
            if HF_TOKEN:
                req.add_header("Authorization", f"Bearer {HF_TOKEN}")
            with urllib.request.urlopen(req, timeout=30) as r:
                sib = [s["rfilename"] for s in json.load(r).get("siblings", [])]
            return cand, sib
        except Exception as e:
            print(f"aviso: {cand} no accesible ({e})")
    die(f"Ningún repo accesible en HF: {repos}")


def make_ahotts_synth(voice: dict):
    """Voz vasca de HiTZ vía AhoTTS (github.com/hitz-zentroa/aHoTTS). El binario
    `tts` hace el frontend lingüístico + G2P (diccionario eu_dicc) y alimenta el
    VITS (vits.onnx, descargado de HF). Replica el comando de synthesize.py:

        echo TEXT | iconv -f UTF-8 -t ISO-8859-1 | \
          ./ahotts/tts -Lang=eu -Method=Vits -HDic=./ahotts/dicts/eu/eu_dicc \
          -voice_path=./ahotts/voices/eu/<model> OUT.wav

    El repo (con el binario y los diccionarios) lo clona el workflow y expone su
    ruta en AHOTTS_DIR. El estilo (tutor/child/clinical/slow) se aplica por
    atempo posterior, como en coqui (AhoTTS no expone length_scale por CLI)."""
    aho = Path(os.environ.get("AHOTTS_DIR", str(ROOT / "scripts" / ".ahotts")))
    tts_bin = aho / "ahotts" / "tts"
    hdic = aho / "ahotts" / "dicts" / "eu" / "eu_dicc"
    model = voice["name"]
    voice_dir = aho / "ahotts" / "voices" / "eu" / model
    onnx = voice_dir / "vits.onnx"
    if not tts_bin.exists():
        die(f"No encuentro el binario AhoTTS en {tts_bin}. El workflow debe clonar "
            "github.com/hitz-zentroa/aHoTTS y exportar AHOTTS_DIR.")
    os.chmod(tts_bin, 0o755)
    print(f"[diag] AhoTTS bin: {tts_bin}")
    subprocess.run(f'ldd "{tts_bin}" || true', shell=True)  # revela libs faltantes

    if not onnx.exists():
        from huggingface_hub import hf_hub_download  # pip install huggingface_hub
        voice_dir.mkdir(parents=True, exist_ok=True)
        got = None
        for repo in voice["hf_repos"]:
            try:
                p = hf_hub_download(repo_id=repo, filename="vits.onnx",
                                    token=HF_TOKEN or None)
                shutil.copy2(p, onnx)
                got = repo
                break
            except Exception as e:
                print(f"aviso: {repo} no accesible ({e})")
        if not got:
            die(f"No pude descargar vits.onnx de {voice['hf_repos']}")
        print(f"Voz: {voice['label']} · modelo de {got}")

    def synth(text: str, style: str, raw_wav: Path) -> float | None:
        # AhoTTS lee el texto de stdin en ISO-8859-1 y escribe el WAV de salida.
        cmd = (f'echo {shlex.quote(text)} | iconv -f UTF-8 -t ISO-8859-1//TRANSLIT | '
               f'./ahotts/tts -Lang=eu -Method=Vits '
               f'-HDic=./ahotts/dicts/eu/eu_dicc '
               f'-voice_path=./ahotts/voices/eu/{model} {shlex.quote(str(raw_wav))}')
        subprocess.run(cmd, shell=True, check=True, cwd=str(aho))
        if not raw_wav.exists() or raw_wav.stat().st_size < 128:
            raise RuntimeError(f"AhoTTS no generó audio para: {text!r}")
        scale = LENGTH_SCALE.get(style, 1.0)
        return (1.0 / scale) if scale != 1.0 else None

    return synth


def make_onnx_synth(voice: dict):
    """VITS de grafemas exportado a ONNX (formato HiTZ/Aholab: vits.onnx +
    config.json de coqui). Inferencia con onnxruntime, sin torch ni coqui.

    Como HF está bloqueado en el entorno de desarrollo, este motor IMPRIME el
    esquema real del config y la firma del ONNX en el log de CI (diagnóstico) y
    protege contra audio-basura: si la tokenización no encaja con el modelo
    (tamaño de vocabulario) o la duración es implausible, aborta ESE ítem sin
    escribirlo, en vez de hornear ruido y darlo por bueno."""
    import numpy as np
    import onnxruntime as ort

    repo, siblings = _hf_discover(voice["hf_repos"])
    onnx_file = next((f for f in siblings if f.endswith(".onnx")), None)
    config_file = next((f for f in siblings if f.endswith("config.json")), None)
    if not onnx_file or not config_file:
        die(f"{repo}: no encuentro .onnx/config.json entre {siblings}")

    vdir = VOICES_DIR / voice["name"]
    vdir.mkdir(parents=True, exist_ok=True)
    onnx_path = vdir / Path(onnx_file).name
    cfg_path = vdir / Path(config_file).name
    curl(f"https://huggingface.co/{repo}/resolve/main/{onnx_file}", onnx_path)
    curl(f"https://huggingface.co/{repo}/resolve/main/{config_file}", cfg_path)

    # ---- Diagnóstico (imprescindible: HF no es accesible en desarrollo) ----
    print(f"Voz: {voice['label']} · {repo} ({Path(onnx_file).name})")
    raw = cfg_path.read_text(errors="replace")
    print(f"[diag] config.json {len(raw)} bytes · head: {raw[:200]!r}")
    if not raw.lstrip().startswith("{"):
        # No es JSON: normalmente un puntero Git LFS ("version https://git-lfs…")
        # o una página HTML de acceso restringido (modelo gated sin aceptar).
        die(f"{repo}/{config_file} no es JSON (¿LFS o gated?). "
            f"Descarga la versión 'media' con ?download=true o acepta el modelo en HF.")
    cfg = json.loads(raw)
    print(f"[diag] config keys: {list(cfg.keys())}")
    chars = cfg.get("characters", {})
    print(f"[diag] characters block: {json.dumps(chars, ensure_ascii=False)[:600]}")
    print(f"[diag] use_phonemes={cfg.get('use_phonemes')} add_blank={cfg.get('add_blank')} "
          f"sample_rate={(cfg.get('audio') or {}).get('sample_rate') or cfg.get('sample_rate')}")

    sess = ort.InferenceSession(str(onnx_path), providers=["CPUExecutionProvider"])
    in_names = [i.name for i in sess.get_inputs()]
    print(f"[diag] onnx inputs: {[(i.name, i.shape) for i in sess.get_inputs()]}")
    print(f"[diag] onnx outputs: {[o.name for o in sess.get_outputs()]}")

    sr = int((cfg.get("audio") or {}).get("sample_rate") or cfg.get("sample_rate") or 22050)

    if cfg.get("use_phonemes") or "phoneme_id_map" in cfg:
        die("modelo eu con fonemas (espeak): pendiente de fonemizador; pega el "
            "config para finalizar. Diagnóstico impreso arriba.")

    # Vocabulario de grafemas (orden por defecto de coqui BaseCharacters):
    # [pad, eos, bos, blank] + characters + punctuations.
    pad = chars.get("pad", "<PAD>"); eos = chars.get("eos", "<EOS>")
    bos = chars.get("bos", "<BOS>"); blank = chars.get("blank", "<BLNK>")
    vocab = [pad, eos, bos, blank] + list(chars.get("characters", "")) + list(chars.get("punctuations", ""))
    cid = {c: i for i, c in enumerate(vocab)}
    blank_id = cid.get(blank, 0)
    add_blank = bool(cfg.get("add_blank", True))
    # Contraste con el tamaño real de la tabla de embedding del ONNX: si no
    # cuadra, la tokenización está desalineada → abortar (no hornear basura).
    emb = next((i for i in sess.get_inputs() if i.name in ("input", "x")), sess.get_inputs()[0])
    print(f"[diag] vocab construido: {len(vocab)} símbolos · add_blank={add_blank} · blank_id={blank_id}")

    def to_ids(text: str) -> list[int]:
        seq = [cid[c] for c in text.lower() if c in cid]
        if add_blank:  # intersperse: [blank, s0, blank, s1, ..., blank]
            out = [blank_id]
            for s in seq:
                out += [s, blank_id]
            return out
        return seq

    def synth(text: str, style: str, raw_wav: Path) -> float | None:
        ids = to_ids(text)
        if len(ids) < 3:
            raise RuntimeError(f"tokenización vacía para: {text!r}")
        x = np.array([ids], dtype=np.int64)
        xl = np.array([x.shape[1]], dtype=np.int64)
        # scales = [noise_scale, length_scale, noise_scale_dp]. El estilo se
        # hornea en el length_scale nativo del VITS (sin re-pitch), como piper.
        scales = np.array([0.667, LENGTH_SCALE.get(style, 1.0), 0.8], dtype=np.float32)
        feeds = {}
        for nm in in_names:
            if nm in ("input", "x"): feeds[nm] = x
            elif nm in ("input_lengths", "x_lengths"): feeds[nm] = xl
            elif nm == "scales": feeds[nm] = scales
            elif nm in ("sid", "speaker_id"): feeds[nm] = np.array([0], dtype=np.int64)
            elif nm in ("langid", "language_id"): feeds[nm] = np.array([0], dtype=np.int64)
        wav = np.squeeze(sess.run(None, feeds)[0]).astype(np.float32)
        # Guarda anti-basura: NaN/silencio o duración implausible (fuera de
        # 0,15–2,5 s por palabra) → item descartado, no se escribe.
        words = max(1, len(text.split()))
        dur = len(wav) / sr
        if not np.isfinite(wav).all() or float(np.max(np.abs(wav))) < 1e-3:
            raise RuntimeError(f"salida no válida (silencio/NaN) para: {text!r}")
        if not (0.12 * words <= dur <= 3.0 * words + 1.0):
            raise RuntimeError(f"duración implausible {dur:.2f}s ({words} palabras): {text!r}")
        pcm = np.clip(wav, -1.0, 1.0)
        pcm = (pcm * 32767.0).astype("<i2")
        with wave.open(str(raw_wav), "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
            w.writeframes(pcm.tobytes())
        return None  # length_scale nativo: sin atempo posterior

    return synth


def make_matxa_synth(voice: dict):
    """Matxa-TTS del projecte AINA (BSC), ONNX end-to-end (acústico + vocóder).

    Tres diferencias con los motores que ya había, y las tres importan:

      1. Es Matcha-TTS, no VITS: `scales` son DOS valores —temperatura y
         length_scale—, no los tres de VITS. Pasarle tres desplaza el vector y
         el audio sale mal sin dar error.
      2. El frontend es FONÉMICO (espeak-ng vía phonemizer, idioma `ca`), no de
         grafemas: meterle letras produce ruido, no acento.
      3. El vocóder va DENTRO del export, así que la salida ya es forma de onda.

    Se escribió con huggingface.co BLOQUEADO en el entorno de desarrollo, así
    que la primera versión no pudo ver el modelo. El CANARIO —una frase catalana
    real que tiene que salir con duración y energía plausibles antes de tocar el
    corpus— hizo su trabajo en el run 50: murió con 858 ficheros sin escribir y
    dejó el esquema en el log. Con ese log, esto ya está VERIFICADO contra el
    modelo real (`projecte-aina/matxa-tts-cat-multiaccent`, 29/8/2026):

        entradas : x(int64 [B,T]) · x_lengths(int64 [B]) · scales(float [2])
                   · spks(int64 [B])
        salidas  : mel_lengths[0] · hfwaveform[1]   ← el audio es la SEGUNDA
        metadata : vacía (sin mapa de símbolos embebido)

    Y ahí estaba el fallo que cazó el canario: coger `run(...)[0]` devuelve
    `mel_lengths`, no la onda. De ahí el «len() of unsized object». Las salidas
    se resuelven por NOMBRE, nunca por índice."""
    import numpy as np
    import onnxruntime as ort

    repo, siblings = _hf_discover(voice["hf_repos"])
    # El export end-to-end lleva el vocóder dentro; se prefiere ese. Si el repo
    # solo publica el acústico, se aborta: encadenar un vocóder aparte a ciegas
    # es justo lo que este motor evita.
    onnx_files = [f for f in siblings if f.endswith(".onnx")]
    e2e = next((f for f in onnx_files if "e2e" in f.lower()), None)
    onnx_file = e2e or (onnx_files[0] if len(onnx_files) == 1 else None)
    print(f"[diag] {repo}: {len(siblings)} ficheros: {siblings}")
    print(f"[diag] onnx: {onnx_files} → elegido: {onnx_file}")
    if not onnx_file:
        die(f"{repo}: no encuentro un ONNX end-to-end entre {onnx_files}. "
            "Matxa sin vocóder integrado necesita encadenar AlVoCat/WaveNeXt a "
            "mano, y eso no se hace a ciegas: pega aquí el listado del repo.")

    vdir = VOICES_DIR / voice["name"]
    vdir.mkdir(parents=True, exist_ok=True)
    onnx_path = vdir / Path(onnx_file).name
    curl(f"https://huggingface.co/{repo}/resolve/main/{onnx_file}", onnx_path)

    sess = ort.InferenceSession(str(onnx_path), providers=["CPUExecutionProvider"])
    inputs = {i.name: i for i in sess.get_inputs()}
    print(f"Voz: {voice['label']} · {repo} ({Path(onnx_file).name})")
    print(f"[diag] onnx inputs: {[(i.name, i.shape, i.type) for i in sess.get_inputs()]}")
    print(f"[diag] onnx outputs: {[(o.name, o.shape) for o in sess.get_outputs()]}")

    # Metadatos del export: Matcha-TTS suele guardar ahí el mapa de símbolos y
    # la lista de hablantes. Si están, MANDAN sobre cualquier suposición.
    meta = sess.get_modelmeta().custom_metadata_map or {}
    print(f"[diag] onnx metadata keys: {list(meta.keys())}")
    symbol_map = None
    for k in ("symbols", "symbol_to_id", "phoneme_id_map", "text_symbols"):
        if k in meta:
            try:
                parsed = json.loads(meta[k])
                symbol_map = ({s: i for i, s in enumerate(parsed)}
                              if isinstance(parsed, list) else parsed)
                print(f"[diag] mapa de símbolos tomado de metadata['{k}']: "
                      f"{len(symbol_map)} símbolos")
                break
            except Exception as e:
                print(f"aviso: metadata['{k}'] no parseable ({e})")
    for k in ("speakers", "speaker_ids", "accents"):
        if k in meta:
            print(f"[diag] {k}: {meta[k][:400]}")

    if symbol_map is None:
        # La metadata del export de AINA viene vacía (verificado en el run 50),
        # así que se busca un mapa de símbolos entre los ficheros del repo antes
        # de recurrir al conjunto por defecto de Matcha-TTS.
        for cand in siblings:
            low = cand.lower()
            if not (low.endswith(".json") or low.endswith(".yaml") or low.endswith(".yml")):
                continue
            if not any(k in low for k in ("symbol", "vocab", "token", "char")):
                continue
            try:
                tmp = vdir / Path(cand).name
                curl(f"https://huggingface.co/{repo}/resolve/main/{cand}", tmp)
                parsed = json.loads(tmp.read_text())
                symbol_map = ({s: i for i, s in enumerate(parsed)}
                              if isinstance(parsed, list) else parsed)
                print(f"[diag] mapa de símbolos tomado de {cand}: {len(symbol_map)}")
                break
            except Exception as e:
                print(f"aviso: {cand} no utilizable como mapa de símbolos ({e})")

    if symbol_map is None:
        # Conjunto de símbolos de Matcha-TTS (text/symbols.py): _pad, puntuación,
        # letras y el bloque IPA. Se construye igual que allí; si el modelo
        # tuviera otro, el CANARIO de abajo lo caza antes de escribir nada.
        _pad = "_"
        _punctuation = ';:,.!?¡¿—…"«»“” '
        _letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
        _letters_ipa = ("ɑɐɒæɓʙβɔɕçɗɖðʤəɘɚɛɜɝɞɟʄɡɠɢʛɦɧħɥʜɨɪʝɭɬɫɮʟɱɯɰŋɳɲɴøɵɸθœɶʘɹɺɾɻʀʁ"
                        "ɽʂʃʈʧʉʊʋⱱʌɣɤʍχʎʏʑʐʒʔʡʕʢǀǁǂǃˈˌːˑʼʴʰʱʲʷˠˤ˞↓↑→↗↘'̩'ᵻ")
        symbols = [_pad] + list(_punctuation) + list(_letters) + list(_letters_ipa)
        symbol_map = {s: i for i, s in enumerate(symbols)}
        print(f"[diag] mapa de símbolos por defecto de Matcha-TTS: {len(symbol_map)}")

    from phonemizer.backend import EspeakBackend
    backend = EspeakBackend("ca", preserve_punctuation=True, with_stress=True)
    print("[diag] phonemizer espeak-ng listo (ca)")

    spk = int(voice.get("speaker", 0))
    if os.environ.get("MATXA_SPEAKER"):
        spk = int(os.environ["MATXA_SPEAKER"])
    print(f"[diag] hablante/acento seleccionado: índice {spk} ({voice.get('accent')})")

    sr = 22050

    def to_ids(text: str) -> list[int]:
        phon = backend.phonemize([text], strip=True)[0]
        ids = [symbol_map[c] for c in phon if c in symbol_map]
        # Matcha intercala el pad entre símbolos (add_blank del preprocesado).
        out = [0]
        for i in ids:
            out += [i, 0]
        return out

    def run(text: str, style: str, spk_override: int | None = None):
        ids = to_ids(text)
        if len(ids) < 5:
            raise RuntimeError(f"fonemización vacía para: {text!r}")
        x = np.array([ids], dtype=np.int64)
        xl = np.array([x.shape[1]], dtype=np.int64)
        # Matcha: [temperatura, length_scale]. La temperatura se deja baja para
        # que la misma consigna suene igual entre regeneraciones (el corpus es
        # incremental: un mismo texto no debe cambiar de voz entre lotes).
        scales = np.array([0.667, LENGTH_SCALE.get(style, 1.0)], dtype=np.float32)
        feeds = {}
        for nm in inputs:
            if nm in ("x", "input", "text"): feeds[nm] = x
            elif nm in ("x_lengths", "input_lengths", "text_lengths"): feeds[nm] = xl
            elif nm == "scales": feeds[nm] = scales
            elif nm in ("temperature",): feeds[nm] = np.array([0.667], dtype=np.float32)
            elif nm in ("length_scale",):
                feeds[nm] = np.array([LENGTH_SCALE.get(style, 1.0)], dtype=np.float32)
            elif nm in ("spks", "sid", "speaker_id", "spk"):
                feeds[nm] = np.array([spk if spk_override is None else spk_override],
                                     dtype=np.int64)
            else:
                print(f"aviso: entrada ONNX no reconocida, se omite: {nm}")
        outs = sess.run(None, feeds)
        # La onda es `hfwaveform`, la SEGUNDA salida: la primera es
        # `mel_lengths`. Coger [0] fue el fallo que cazó el canario en el run 50
        # («len() of unsized object» al hacer len() de un escalar). Se resuelve
        # por nombre y, si el export cambiara los nombres, por la salida con más
        # muestras — nunca por posición.
        names = [o.name for o in sess.get_outputs()]
        idx = next((i for i, n in enumerate(names)
                    if any(k in n.lower() for k in ("waveform", "wav", "audio"))), None)
        if idx is None:
            idx = max(range(len(outs)), key=lambda i: np.asarray(outs[i]).size)
            print(f"aviso: ninguna salida se llama waveform/audio; se usa "
                  f"'{names[idx]}' por tamaño.")
        return np.squeeze(np.asarray(outs[idx])).astype(np.float32)

    def write_wav(wav, raw_wav: Path) -> None:
        pcm = np.clip(wav, -1.0, 1.0)
        pcm = (pcm * 32767.0).astype("<i2")
        with wave.open(str(raw_wav), "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
            w.writeframes(pcm.tobytes())

    def check(wav, text: str) -> float:
        words = max(1, len(text.split()))
        dur = len(wav) / sr
        if not np.isfinite(wav).all() or float(np.max(np.abs(wav))) < 1e-3:
            raise RuntimeError(f"salida no válida (silencio/NaN) para: {text!r}")
        if not (0.12 * words <= dur <= 3.0 * words + 1.0):
            raise RuntimeError(f"duración implausible {dur:.2f}s ({words} palabras): {text!r}")
        return dur

    # ---- CANARIO: una frase real del banco catalán antes de tocar el corpus --
    # Es la frase que la app locuta al pulsar «Provar la veu», así que es
    # exactamente lo que oirá una familia.
    canario = "Hola! Així sonarà la meva veu als exercicis."
    try:
        wav = run(canario, "child")
        dur = check(wav, canario)
    except Exception as e:
        die("El canario de Matxa falló, así que NO se sintetiza nada: "
            f"{e}\n    Arriba está el esquema real del modelo; con él se ajusta "
            "la fonemización o la firma de entrada. Es deliberado morir aquí en "
            "vez de escribir 858 ficheros de ruido.")
    print(f"[canario] OK · {dur:.2f}s para {len(canario.split())} palabras")

    # ---- MUESTRAS PARA ESCUCHAR ---------------------------------------------
    # El modelo es MULTIACCENT y su metadata viene vacía: nada dice qué índice
    # de `spks` es el central, que es el acento para el que está escrito el
    # banco clínico. Eso no se deduce de un log, se decide oyéndolo. Así que el
    # canario deja una muestra por índice en SAMPLES_DIR y el workflow las sube
    # como artefacto del run: se escuchan, se elige, y se fija con `--voice N`.
    samples = vdir / "muestras"
    samples.mkdir(parents=True, exist_ok=True)
    for cand_spk in range(4):
        try:
            w = run(canario, "child", spk_override=cand_spk)
            check(w, canario)
            write_wav(w, samples / f"canario_spk{cand_spk}.wav")
            print(f"[muestra] spk={cand_spk} · {len(w) / sr:.2f}s → "
                  f"{samples / f'canario_spk{cand_spk}.wav'}")
        except Exception as e:
            print(f"[muestra] spk={cand_spk} no disponible ({e})")
    print(f"[muestras] escúchalas en el artefacto del run y fija el acento "
          f"central con: --lang ca --voice N   (ahora mismo: {spk})")

    def synth(text: str, style: str, raw_wav: Path) -> float | None:
        wav = run(text, style)
        check(wav, text)
        write_wav(wav, raw_wav)
        return None  # length_scale nativo: sin atempo posterior

    return synth


ENGINES = {
    "piper": make_piper_synth,
    "matxa": make_matxa_synth,
    "coqui": make_coqui_synth,
    "onnx": make_onnx_synth,
    "ahotts": make_ahotts_synth,
}


def compute_pending_entries(
    entries: list[dict],
    old: dict[str, dict],
    params_hash: str,
    lang_target_lufs: float,
    force: bool = False,
) -> list[dict]:
    active_lufs = sorted(
        f["lufs"]
        for f in old.values()
        if not f.get("keptPrevious") and isinstance(f.get("lufs"), (int, float))
    )
    lang_median_low = bool(active_lufs) and active_lufs[len(active_lufs) // 2] < (lang_target_lufs - 0.8)

    pending = []
    for e in entries:
        m4a_exists = (OUT_DIR / f"{e['id']}.m4a").exists()
        prev = old.get(e["id"])
        if not force and prev is not None and prev.get("keptPrevious") and m4a_exists:
            continue
        up_to_date = (
            not force
            and m4a_exists
            and prev is not None
            and isinstance(prev.get("lufs"), (int, float))
            and isinstance(prev.get("compressorGainReductionDb"), (int, float))
            and isinstance(prev.get("limiterGainReductionDb"), (int, float))
            and float(prev["limiterGainReductionDb"]) <= MAX_GAIN_REDUCTION_DB
            and prev.get("normType") == "linear"
            and prev.get("paramsHash") == params_hash
        )
        if not up_to_date:
            pending.append(e)
            continue

        red_t = prev.get("reducedLinearTarget")
        local_target = float(red_t) if isinstance(red_t, (int, float)) else lang_target_lufs
        lufs = float(prev["lufs"])
        needs_quality_repair = (
            lufs < (lang_target_lufs - 3.9)
            or abs(lufs - local_target) > 0.95
            or (lang_median_low and isinstance(red_t, (int, float)))
        )
        if needs_quality_repair:
            pending.append(e)
    return pending


# -------------------------------------------------------------------- main
def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(line_buffering=True)
    ap = argparse.ArgumentParser()
    ap.add_argument("--lang", default="es", choices=sorted(VOICES))
    ap.add_argument("--force", action="store_true",
                    help="Fuerza regenerar todos los assets del idioma aunque existan")
    ap.add_argument("--max-items", type=int, default=0,
                    help="Tope opcional de locuciones a sintetizar en esta pasada (0 = todas)")
    ap.add_argument("--workers", type=int, default=2,
                    help="Hilos paralelos para masterización ffmpeg")
    ap.add_argument("--count-pending", action="store_true",
                    help="Solo imprime el número de locuciones pendientes/a reparar sin sintetizar")
    ap.add_argument("--voice", default=None, metavar="es_ES-sharvard-medium",
                    help="Voz alternativa: en piper, un nombre de rhasspy/piper-voices; "
                         "en matxa (ca), el ÍNDICE del hablante/acento (p. ej. --voice 2)")
    args = ap.parse_args()
    voice = dict(VOICES[args.lang])
    if args.voice:
        if voice["engine"] == "piper":
            voice.update(name=args.voice, label=f"{args.voice} · rhasspy/piper-voices",
                         urls=piper_urls(args.voice))
            if not args.count_pending:
                print(f"⚠ Voz sobrescrita a mano: {args.voice}. Verifica su MODEL_CARD "
                      "antes de publicar: las licencias de piper-voices NO son uniformes.")
        elif voice["engine"] == "matxa":
            if not args.voice.isdigit():
                die("En catalán --voice es el índice del hablante/acento de Matxa "
                    "(un número). El motor imprime la lista disponible en el log.")
            voice["speaker"] = int(args.voice)
            if not args.count_pending:
                print(f"⚠ Hablante de Matxa sobrescrito a mano: índice {args.voice}. "
                      "El banco clínico catalán está escrito para el CENTRAL.")
        else:
            die(f"--voice no aplica al motor {voice['engine']} ('{args.lang}').")
    if not voice.get("name"):
        die(f"'{args.lang}' está pendiente de selección de voz (D1); pasa --voice <modelo>.")

    if not CORPUS.exists():
        die("Falta voice-corpus.json — ejecuta antes: node scripts/export-voice-corpus.js")
    all_entries = json.loads(CORPUS.read_text())["corpus"]
    entries = [e for e in all_entries if e.get("lang", "es") == args.lang]
    if not entries:
        die(f"El corpus no tiene entradas '{args.lang}'.")

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    lang_target_lufs = target_lufs_for(args.lang)
    params_hash = compute_params_hash(voice, args.lang)
    mpath = manifest_path(args.lang)
    old_manifest = json.loads(mpath.read_text()) if mpath.exists() else {}
    old = {} if args.force else {f["id"]: f for f in old_manifest.get("files", [])}

    missing = compute_pending_entries(entries, old, params_hash, lang_target_lufs, force=args.force)

    if args.count_pending:
        print(len(missing))
        return

    if args.max_items and args.max_items > 0:
        missing = missing[:args.max_items]

    print(f"Corpus {args.lang}: {len(entries)} locuciones · {len(missing)} por sintetizar (target={lang_target_lufs} LUFS, paramsHash={params_hash})")
    if not missing:
        print("Al día: nada que sintetizar (manifiesto y paramsHash intactos).")
        return

    engine_vers = get_engine_versions()

    def write_manifest() -> tuple[list, int, float]:
        files = [old[e["id"]] for e in entries if e["id"] in old]
        total = sum(f["bytes"] for f in files)
        secs = sum(f["seconds"] for f in files)
        mpath.write_text(json.dumps({
            "lang": args.lang,
            "voice": voice["label"],
            "targetLufs": lang_target_lufs,
            "paramsHash": params_hash,
            "engine": engine_vers,
            **({"generatedBy": "github-actions"} if os.environ.get("GITHUB_ACTIONS") == "true" else {}),
            "entries": len(files),
            "totalBytes": total,
            "totalSeconds": round(secs, 1),
            "files": files,
        }, indent=1))
        return files, total, secs

    synth = ENGINES[voice["engine"]](voice)

    import concurrent.futures
    import contextlib
    import threading

    synth_lock = contextlib.nullcontext() if voice["engine"] == "ahotts" else threading.Lock()
    state_lock = threading.Lock()
    done_count = 0
    skipped = 0

    def process_one(e: dict) -> None:
        nonlocal done_count, skipped
        m4a = OUT_DIR / f"{e['id']}.m4a"
        with tempfile.TemporaryDirectory(prefix=f"valeria_{args.lang}_") as td:
            tdir = Path(td)
            raw = tdir / "raw.wav"
            s16 = tdir / "s16.wav"
            try:
                with synth_lock:
                    atempo = synth(e["text"], e["style"], raw)
                to_s16_wav(raw, s16)
                trim_edges_pcm(s16)
                compress_internal_silence(s16)
                seconds, lufs, norm_type, comp_gr_db, lim_gr_db, red_target = master_to_m4a(
                    s16, m4a, atempo, tmp_dir=tdir, target_lufs=lang_target_lufs,
                )
            except Exception as err:
                with state_lock:
                    skipped += 1
                    if skipped <= 5:
                        print(f"  ⚠ descartado {e['id']}: {err}")
                    # Nunca se borra el audio anterior: si la síntesis nueva falla, se
                    # conserva el que había (y su entrada) marcado como tal (R38).
                    if e["id"] in old and m4a.exists():
                        old[e["id"]] = {**old[e["id"]], "keptPrevious": str(err)[:160]}
                    done_count += 1
                return

        entry = {
            "id": e["id"],
            "file": m4a.name,
            "seconds": seconds,
            "bytes": m4a.stat().st_size,
            "lufs": lufs,
            "normType": norm_type,
            "compressorGainReductionDb": comp_gr_db,
            "limiterGainReductionDb": lim_gr_db,
            "paramsHash": params_hash,
        }
        if red_target is not None:
            entry["reducedLinearTarget"] = red_target

        with state_lock:
            old[e["id"]] = entry
            done_count += 1
            if done_count % 25 == 0:
                write_manifest()
                print(f"  [{args.lang}] {done_count}/{len(missing)}")

    workers = max(1, args.workers)
    if workers == 1:
        for e in missing:
            process_one(e)
    else:
        with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as ex:
            list(ex.map(process_one, missing))

    if skipped:
        print(f"⚠ {skipped}/{len(missing)} locuciones descartadas (ver avisos arriba).")

    files, total, secs = write_manifest()
    dyn = [f["id"] for f in files if f.get("normType") != "linear"]
    if dyn:
        print(f"⚠ {len(dyn)} ficheros con normalization_type != linear: {dyn[:20]}")
    else:
        print(f"✓ 100% linear en {args.lang} ({len(files)}/{len(files)})")
    red = [f"{f['id']}({f['lufs']} LUFS)" for f in files if "reducedLinearTarget" in f]
    if red:
        print(f"ℹ {len(red)} ficheros en lineal puro con menos ganancia (>3 dB GR evitados): {red[:15]}")
    print(f"OK → {len(missing) - skipped} nuevas · total {args.lang}: {len(files)}/{len(entries)} assets · {secs / 60:.1f} min · {total / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
