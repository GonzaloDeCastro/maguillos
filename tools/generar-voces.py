"""Genera las voces de los magos: assets/voces/<escuela>/*.mp3 y client/voces-lista.js.
Usa la voz Microsoft Pablo de Windows y le da a cada escuela su propio timbre de viejito con ffmpeg
(pip install imageio-ffmpeg). Correr de nuevo cada vez que cambien los poderes o las frases."""
import hashlib, json, os, subprocess, tempfile
from xml.sax.saxutils import escape
import imageio_ffmpeg

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "voces")
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
SR = 22050

# tono: <1 mas grave (garganta mas grande) · ritmo: <1 mas lento · temblor: la voz quebrada del anciano
VOCES = {
    "fuego":     {"tono": 0.93, "ritmo": 1.00, "temblor": (6.5, 0.16), "extra": "acompressor=threshold=0.08:ratio=4:makeup=2,treble=g=4"},
    "hielo":     {"tono": 1.12, "ritmo": 0.86, "temblor": (5.2, 0.34), "extra": "highpass=f=170,aecho=0.8:0.5:35:0.18"},
    "oscuridad": {"tono": 0.74, "ritmo": 0.86, "temblor": (4.2, 0.18), "extra": "bass=g=4,aecho=0.8:0.65:90|160:0.30|0.18"},
    "luz":       {"tono": 1.00, "ritmo": 0.90, "temblor": (5.0, 0.22), "extra": "lowpass=f=6500,aecho=0.8:0.55:60:0.20"},
    "druida":    {"tono": 0.83, "ritmo": 0.93, "temblor": (7.5, 0.28), "extra": "tremolo=f=28:d=0.35,lowpass=f=4800"},
    "tormenta":  {"tono": 0.88, "ritmo": 1.04, "temblor": (8.0, 0.14), "extra": "acompressor=threshold=0.09:ratio=3:makeup=2,aecho=0.8:0.6:55|120:0.24|0.12"},
}


def main():
    lines = json.loads(subprocess.run(["node", os.path.join(ROOT, "tools", "voces-lineas.js")], capture_output=True, check=True).stdout.decode("utf-8"))
    tmp = tempfile.mkdtemp(prefix="voces-")
    jobs = []
    for i, it in enumerate(lines):
        text = "¡%s!" % it["text"] if it["kind"] == "grito" else it["text"]
        it["wav"] = os.path.join(tmp, "%04d.wav" % i)
        ssml = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='es-ES'>%s</speak>" % escape(text)
        jobs.append({"ssml": ssml, "wav": it["wav"]})
    jobfile = os.path.join(tmp, "trabajos.json")
    with open(jobfile, "w", encoding="utf-8") as f:
        json.dump(jobs, f, ensure_ascii=False)
    subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", os.path.join(ROOT, "tools", "voces-sintetizar.ps1"), "-Trabajos", jobfile], check=True)

    table, wanted = {}, set()
    for it in lines:
        school, text, v = it["school"], it["text"], VOCES[it["school"]]
        pitch, tempo = v["tono"], v["ritmo"] * (1.05 if it["kind"] == "grito" else 1.0)
        name = "%s/%s.mp3" % (school, hashlib.md5(text.encode("utf-8")).hexdigest()[:10])
        dest = os.path.join(OUT, *name.split("/"))
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        chain = ",".join([
            "silenceremove=start_periods=1:start_threshold=-45dB",
            "aresample=%d" % SR, "asetrate=%d" % round(SR * pitch), "aresample=%d" % SR, "atempo=%.4f" % (tempo / pitch),
            "vibrato=f=%.1f:d=%.2f" % v["temblor"], v["extra"],
            "loudnorm=I=-16:TP=-1.5:LRA=11", "apad=pad_dur=0.12",
        ])
        # en dos pasos: el codificador mp3 se cae si le llegan muestras raras directo de los filtros
        mid = it["wav"] + ".f.wav"
        subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", it["wav"], "-af", chain, "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", mid], check=True)
        subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", mid, "-b:a", "48k", dest], check=True)
        table.setdefault(school, {})[text] = name
        wanted.add(os.path.normcase(dest))

    for school in VOCES:                                   # borra los audios de frases que ya no existen
        folder = os.path.join(OUT, school)
        for fn in os.listdir(folder):
            p = os.path.join(folder, fn)
            if fn.endswith(".mp3") and os.path.normcase(p) not in wanted:
                os.remove(p)
    with open(os.path.join(ROOT, "client", "voces-lista.js"), "w", encoding="utf-8") as f:
        f.write("// generado por tools/generar-voces.py: no editar a mano\nwindow.ArcVoiceList = %s;\n" % json.dumps(table, ensure_ascii=False, separators=(",", ":")))
    total = sum(os.path.getsize(p) for p in wanted)
    print("%d audios, %.1f MB" % (len(wanted), total / 1e6))


if __name__ == "__main__":
    main()
