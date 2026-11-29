"""Arma el video final de la intro: imagen grabada + musica + efectos + narrador + gritos de los magos.
python tools/intro/armar.py <carpeta-de-trabajo>      (necesita imageio-ffmpeg; narrador = voz Pablo de Windows)"""
import json, os, subprocess, sys
from xml.sax.saxutils import escape
import imageio_ffmpeg

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
WORK = os.path.abspath(sys.argv[1])
FF = imageio_ffmpeg.get_ffmpeg_exe()
MUSICA = os.path.join(ROOT, "assets", "sonidos", "musica", "Gathering at the Field.mp3")
DEST = os.path.join(ROOT, "assets", "video", "intro.mp4")
NARRA = {
    "n1": "Hace mil años, la magia se partió en cinco.",
    "n2": "Y de las cenizas, despertaron las sombras.",
    "n3": "Cinco escuelas. Cinco caminos.",
    "n4": "Este mundo necesita un mago.",
    "n5": "No vayas solo.",
    "n6": "En lo profundo, algo muy antiguo te espera.",
    "n7": "Y entre magos, solo queda en pie el mejor.",
    "n8": "Ha llegado la hora.",
    "n9": "Arcanos.",
}

jobs = []
for k, text in NARRA.items():
    ssml = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='es-ES'>%s</speak>" % escape(text)
    jobs.append({"ssml": ssml, "wav": os.path.join(WORK, k + ".wav")})
jobfile = os.path.join(WORK, "narrador.json")
with open(jobfile, "w", encoding="utf-8") as f:
    json.dump(jobs, f, ensure_ascii=False)
subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", os.path.join(ROOT, "tools", "voces-sintetizar.ps1"), "-Trabajos", jobfile], check=True)
# voz grave y con eco de narrador de pelicula
for k in NARRA:
    chain = ("silenceremove=start_periods=1:start_threshold=-45dB,aresample=22050,asetrate=%d,aresample=44100,atempo=1.08,"
             "bass=g=5,aecho=0.8:0.7:70|140:0.28|0.16,loudnorm=I=-15:TP=-1.5,apad=pad_dur=0.3") % round(22050 * 0.80)
    subprocess.run([FF, "-y", "-loglevel", "error", "-i", os.path.join(WORK, k + ".wav"), "-af", chain, "-ar", "44100", "-ac", "2", os.path.join(WORK, k + "_f.wav")], check=True)

data = json.load(open(os.path.join(WORK, "sonidos.json"), encoding="utf-8"))
dur = data["dur"]
narra = [e for e in data["events"] if e["k"] == "narra"]
gritos = [e for e in data["events"] if e["k"] == "voz" and not any(n["t"] - 1 < e["t"] < n["t"] + 3 for n in narra)]

inputs = ["-i", os.path.join(WORK, "mudo.mp4"), "-i", MUSICA, "-i", os.path.join(WORK, "efectos.wav")]
# la musica baja mientras habla el narrador
duck = "+".join("between(t,%.2f,%.2f)" % (n["t"] - 0.1, n["t"] + 2.4) for n in narra)
filters = ["[1:a]atrim=0:%.2f,volume='if(gt(%s,0),0.30,0.55)':eval=frame,afade=t=in:d=2,afade=t=out:st=%.2f:d=3[m]" % (dur, duck, dur - 3),
           "[2:a]volume=0.8[fx]"]
mix = ["[m]", "[fx]"]
voces = [(os.path.join(WORK, e["n"] + "_f.wav"), e["t"], 1.25) for e in narra]
voces += [(os.path.join(ROOT, "assets", "voces", *e["n"].split("/")), e["t"], 0.6) for e in gritos]
for i, (path, t, vol) in enumerate(voces):
    inputs += ["-i", path]
    ms = int(t * 1000)
    filters.append("[%d:a]aresample=44100,aformat=channel_layouts=stereo,volume=%.2f,adelay=%d|%d[v%d]" % (i + 3, vol, ms, ms, i))
    mix.append("[v%d]" % i)
filters.append("%samix=inputs=%d:duration=first:normalize=0,alimiter=limit=0.85:level=false[a]" % ("".join(mix), len(mix)))

os.makedirs(os.path.dirname(DEST), exist_ok=True)
subprocess.run([FF, "-y", "-loglevel", "error"] + inputs + ["-filter_complex", ";".join(filters), "-map", "0:v", "-map", "[a]",
               "-c:v", "libx264", "-preset", "slow", "-crf", "28", "-vf", "scale=in_range=full:out_range=tv", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-t", "%.2f" % dur, "-movflags", "+faststart", DEST], check=True)
subprocess.run([FF, "-y", "-loglevel", "error", "-ss", "%.2f" % (dur - 2), "-i", DEST, "-frames:v", "1", "-q:v", "3", os.path.join(ROOT, "assets", "video", "intro.jpg")], check=True)
print("listo:", DEST, "%.1f s, %.1f MB, narraciones %d, gritos %d" % (dur, os.path.getsize(DEST) / 1e6, len(narra), len(gritos)))
