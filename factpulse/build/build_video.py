#!/usr/bin/env python3
"""
FACT PULSE — full edit build.
1. Renders every shot as a moving 1920x1080 clip (grade + vignette + grain + snow).
2. Builds the ASS overlay: brand mark, title card, date cards, source attributions,
   AI-recreation / visualisation disclaimers, burned Roman-Urdu subtitles, end card.
3. Cuts everything together with the final audio mix.
4. Exports the standalone SRT.
"""
import os, sys, json, subprocess, math

BASE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(BASE)
IMG = os.path.join(ROOT, "images")
FONTS = os.path.join(ROOT, "fonts")
CLIPS = os.path.join(BASE, "clips")
FF = __import__("imageio_ffmpeg").get_ffmpeg_exe()
W, H, FPS = 1920, 1080, 30
sys.path.insert(0, BASE)
from build_visuals import render_shot, make_snow

T = json.load(open(os.path.join(BASE, "timing.json")))
TOTAL = T["mix_duration"]
SEG = {d["seg"]: d for d in T["segments"]}

# ------------------------------------------------------------------ shot list
# (start, end, image, motion, disclaimer)  — disclaimer goes top-right, small
# Boundaries are aligned to the narration caption blocks, not to round numbers,
# so the picture changes on the word rather than near it.
SHOTS = [
    (0.00,   4.17, "01_hook_night.png",      "in_low",     "AI RECREATION"),
    (4.17,   7.39, "14_ski_tracks.png",      "drift_up",   "AI RECREATION"),
    (7.39,   9.78, "13_tent_cut_detail.png", "in",         "AI RECREATION"),
    (9.78,  12.00, "02_urals_wide.png",      "right",      None),
        (12.00, 18.79, "03_hikers_1959.png",     "in",         "AI RECREATION OF 1959 EXPEDITION"),
    (18.79, 21.94, "04_tent_dusk.png",       "in_low",     "AI RECREATION"),
    (21.94, 27.47, "09_pass_map.png",        "left",       "SCHEMATIC MAP"),
    (27.47, 34.03, "08_katabatic_wind.png",  "out",        "AI RECREATION"),
    (34.03, 38.22, "10_final_mountain.png",  "in",         "AI RECREATION"),
    (38.22, 40.18, "04_tent_dusk.png",       "slow",       "AI RECREATION"),
    (40.18, 44.00, "13_tent_cut_detail.png", "out",        "AI RECREATION"),
    (44.00, 47.94, "06_evidence_archive.png", "slow",      "ILLUSTRATIVE — NO REAL DOCUMENTS SHOWN"),
    (47.94, 51.93, "14_ski_tracks.png",      "left",       "AI RECREATION"),
    (51.93, 56.38, "12_cedar_fire.png",      "in_low",     "AI RECREATION"),
    (56.38, 60.81, "11_ravine_spring.png",   "drift_down", "AI RECREATION"),
    (60.81, 64.91, "15_archive_cold_room.png", "in_high",  "ILLUSTRATIVE — NO REAL DOCUMENTS SHOWN"),
    (64.91, 69.00, "11_ravine_spring.png",   "out",        "AI RECREATION"),
    (69.00, 72.70, "12_cedar_fire.png",      "in_low",     "AI RECREATION"),
    (72.70, 77.20, "05_investigation.png",   "right",      "AI RECREATION"),
    (77.20, 81.14, "06_evidence_archive.png", "left",      "ILLUSTRATIVE — NO REAL DOCUMENTS SHOWN"),
    (81.14, 86.32, "16_search_helicopter.png", "right",    "AI RECREATION"),
    (86.32, 89.90, "15_archive_cold_room.png", "slow",     "ILLUSTRATIVE — NO REAL DOCUMENTS SHOWN"),
    (89.90, 93.53, "07_snow_slab.png",       "in",         "SCIENTIFIC VISUALISATION"),
    (93.53, 98.47, "08_katabatic_wind.png",  "right",      "AI RECREATION"),
    (98.47, 103.38, "07_snow_slab.png",      "drift_up",   "SCIENTIFIC VISUALISATION"),
    (103.38, 109.23, "08_katabatic_wind.png", "out",       "AI RECREATION"),
    (109.23, 112.39, "09_pass_map.png",      "in",         "SCHEMATIC MAP"),
    (112.39, 116.40, "10_final_mountain.png", "in",        "AI RECREATION"),
    (116.40, 120.01, "02_urals_wide.png",    "slow",       None),
    (120.01, 122.21, "01_hook_night.png",    "out",        "AI RECREATION"),
    (122.21, 126.40, "10_final_mountain.png", "in_low",    "AI RECREATION"),
    (126.40, TOTAL,  "01_hook_night.png",    "slow",       "AI RECREATION"),
]

# ------------------------------------------------------------------ subtitles
# split the narration into caption lines with proportional timing inside each segment
NARRATION = {
 1: "Burf mein dhaka ek khaima andar se chaqu se kaata gaya.|Nau log raat ke andheray mein nange paon bahar bhaage.|Un mein se koi wapas nahi aaya.",
 2: "Yeh February 1959 ki baat hai.|Soviet Ural pahaaron mein, Igor Dyatlov ki qiyadat mein, nau tajurbakar ski hikers Mount Otorten ja rahe thay.|27 January ko unhon ne chalna shuru kiya.",
 3: "Raste mein ek hiker, Yuri Yudin, bimari ki wajah se laut gaya.|Baqi nau aage barhe.|1 February ki raat mausam bigar gaya, aur woh raasta bhatak kar Kholat Syakhl ki dhalwan par ja pohnche.",
 4: "Mansi zaban mein Kholat Syakhl ka matlab hai — Murdon ka Pahaar.|Wahan khaima lagaya gaya.|26 February ko search party pohnchi: khaima andar se kata hua tha, aur ski, khana, garam kapre — sab andar reh gaye thay.",
 5: "Bahar sirf nange paon ke naqsh thay, jo jungle ki taraf jaate thay.|Jungle ke kinare do jism mile — sirf underwear mein, bujhti hui aag ke paas.|Pahaar par teen aur jism thay, khaimay ki taraf lautne ki halat mein.",
 6: "Woh panch thand se mar chuke thay.|Lekin asli hairat baqi thi.|Baqi chaar log May mein barf ke neeche se bar-aamad hue — teen ke seenay aur khopri buri tarah chooray hue thay, bahar koi zakham nahi.",
 7: "Yeh zakhmein kisi aam avalanche se mel nahi khati thay.|Soviet investigation ne likha: ek qabil-e-tawajjuh qudrat ki taqat — aur case band.|Saalon tak afwahain chalti rahin.|2015 mein Russia ne case dobara khola.",
 8: "2021 mein Johan Gaume aur Alexander Puzrin ne model banaya.|Hikers ne khaima lagane ke liye dhalwan mein step kaata tha.|Neeche barf ki ek kamzor teh thi, aur katabatic hawaon ne upar se barf jama ki.",
 9: "Kai ghante baad ek chhota slab — sirf paanch meter lamba — khaimay par gir gaya.|2022 mein usi jagah asli slab avalanches dekhay gaye, jo ek ghante mein barf tale ghayab ho gaye.|Isi liye 1959 mein kuch nishan nahi mila.",
 10:"Aaj sab se mumkin wajah wahi chhota slab avalanche hai.|Phir bhi un zakhmon ki tafseel, aur kapron par radiation ke asar — aaj tak wazeh nahi.|Aapke khayal mein asli wajah kya thi?|Comment mein batayein, aur aisi mazeed mysteries ke liye Fact Pulse ko subscribe karein.",
}


def wrap(text, max_chars=42):
    words, lines, cur = text.split(), [], ""
    for w in words:
        if len(cur) + len(w) + 1 <= max_chars:
            cur = (cur + " " + w).strip()
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    # balance a two-line caption
    if len(lines) == 2 and len(lines[0]) < len(lines[1]) * 0.55 and " " in lines[1]:
        mv = lines[1].split(" ")
        while len(lines[0]) < len(lines[1]) * 0.8 and len(mv) > 2:
            lines[0] += " " + mv.pop(0)
        lines[1] = " ".join(mv)
    return lines


CAPS = []
for seg, blob in NARRATION.items():
    lines = [s.strip() for s in blob.split("|") if s.strip()]
    s0, s1 = SEG[seg]["start"], SEG[seg]["end"]
    dur = s1 - s0
    weights = [len(l) + 9 for l in lines]
    tot = sum(weights)
    t = s0
    for i, (l, w) in enumerate(zip(lines, weights)):
        d = dur * w / tot
        start, end = t, t + d
        # keep a small breath at the end of the segment
        if i == len(lines) - 1:
            end = min(end, s1 + 0.10)
        CAPS.append({"start": round(start, 3), "end": round(end, 3),
                     "lines": wrap(l), "text": l})
        t += d

# trim collisions / enforce min on-screen time
for i, c in enumerate(CAPS):
    c["end"] = min(c["end"], TOTAL - 0.4)
    if i + 1 < len(CAPS) and c["end"] > CAPS[i + 1]["start"]:
        c["end"] = CAPS[i + 1]["start"] - 0.02
    if c["end"] - c["start"] < 0.9:
        c["end"] = c["start"] + 0.9

# ------------------------------------------------------------------ ASS overlay
def ts(sec):
    h = int(sec // 3600); m = int(sec % 3600 // 60); s = sec % 60
    return f"{h}:{m:02d}:{s:05.2f}"


def C(col, alpha="00"):
    return f"&H{alpha}{col[5:7]}{col[3:5]}{col[1:3]}"


HEAD = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 0
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,FPInterB,58,&H00FFFFFF,&H000000FF,&H00101014,&HA0000000,0,0,0,0,100,100,0,0,1,5,3,2,140,140,58,1
Style: Brand,FPInterM,27,&HBBFFFFFF,&H000000FF,&H9A000000,&H00000000,0,0,0,0,100,100,6,0,1,0,0,7,0,0,0,1
Style: Tag,FPInterM,27,&HBCE8DCC8,&H000000FF,&H8C000000,&H00000000,0,0,0,0,100,100,5,0,1,0,0,9,0,0,0,1
Style: Big,FPBebas,150,&H00F7FAFD,&H000000FF,&H00101216,&H00000000,0,0,0,0,100,100,5,0,1,0,4,5,0,0,0,1
Style: Mid,FPBebas,62,&H00E2D2AC,&H000000FF,&H00101216,&H00000000,0,0,0,0,100,100,9,0,1,0,3,5,0,0,0,1
Style: Small,FPInterM,34,&H00D6DEE8,&H000000FF,&H00101216,&H00000000,0,0,0,0,100,100,2,0,1,2.5,2,5,0,0,0,1
Style: Date,FPBebas,84,&H00FFFFFF,&H000000FF,&H00101216,&H00000000,0,0,0,0,100,100,10,0,1,0,4,8,0,0,190,1
Style: Band,FPInterM,20,&H00000000,&H000000FF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1
Style: End,FPBebas,120,&H00F7FAFD,&H000000FF,&H00101216,&H00000000,0,0,0,0,100,100,14,0,1,0,4,5,0,0,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""

ev = []


def add(layer, start, end, style, text, pos=None):
    if end <= start:
        return
    pre = f"{{\\pos({pos[0]},{pos[1]})}}" if pos else ""
    ev.append(f"Dialogue: {layer},{ts(start)},{ts(end)},{style},,0,0,0,,{pre}{text}")


def fade(tag_in, tag_out):
    return f"{{\\fad({int(tag_in*1000)},{int(tag_out*1000)})}}"



def band(start, end, y0, y1, alpha=0x58, fade_t=0.45):
    """Soft dark plate behind a title so it stays readable on bright plates."""
    if end <= start:
        return
    draw = (f"{{\\an7\\pos(0,{y0})\\p1\\bord0\\shad0"
            f"\\1c&H000000&\\1a&H{alpha:02X}&"
            f"\\fad({int(fade_t*1000)},{int(fade_t*1000)})}}"
            f"m 0 0 l {W} 0 {W} {y1-y0} 0 {y1-y0}")
    ev.append(f"Dialogue: 1,{ts(start)},{ts(end)},Band,,0,0,0,,{draw}")


# --- brand mark, persistent, discreet
add(0, 1.6, TOTAL - 1.4, "Brand", fade(1.2, 1.0) + "F A C T   P U L S E", (110, 70))

# --- hook cards
band(0.95, 4.05, 218, 402)
add(1, 0.95, 4.05, "Big", fade(0.35, 0.35) + "POS 1959", (960, 268))
add(1, 0.95, 4.05, "Small", fade(0.55, 0.35) + "NORTHERN URALS  ·  SOVIET UNION", (960, 356))
band(4.25, 7.30, 214, 292)
add(1, 4.25, 7.30, "Mid", fade(0.30, 0.30) + "NINE PEOPLE.  ONE CUT TENT.", (960, 250))

# --- title card sits exactly on "Yeh February 1959 ki baat hai"
band(9.85, 12.00, 350, 660, 0x66)
add(2,  9.85, 12.00, "Big", fade(0.45, 0.45) + "THE DYATLOV PASS", (960, 430))
add(2, 10.05, 12.00, "Mid", fade(0.55, 0.45) + "MYSTERY", (960, 520))
add(2, 10.30, 12.00, "Small", fade(0.70, 0.45) + "NORTHERN URALS  ·  SOVIET UNION  ·  WINTER 1959", (960, 610))

# --- date / fact cards, each pinned to the line that claims it
add(1, 12.05, 15.20, "Date", fade(0.35, 0.40) + "JANUARY  1959", (960, 232))
band(27.50, 30.60, 252, 348)
add(1, 27.50, 30.60, "Date", fade(0.35, 0.40) + "1  FEBRUARY  1959", (960, 300))
band(34.05, 37.20, 246, 420)
add(1, 34.05, 37.20, "Date", fade(0.35, 0.40) + "KHOLAT SYAKHL", (960, 300))
add(1, 34.35, 37.20, "Small", fade(0.55, 0.40) + "MANSI FOR  \"DEAD MOUNTAIN\"", (960, 380))
band(40.20, 43.60, 246, 420)
add(1, 40.20, 43.60, "Date", fade(0.35, 0.40) + "26  FEBRUARY  1959", (960, 300))
add(1, 40.50, 43.60, "Small", fade(0.55, 0.40) + "THE TENT IS FOUND", (960, 380))
add(1, 64.95, 68.10, "Date", fade(0.35, 0.40) + "4  MAY  1959", (960, 300))
add(1, 81.18, 85.40, "Date", fade(0.35, 0.40) + "1959 — 2015", (960, 300))
add(1, 81.48, 85.40, "Small", fade(0.55, 0.40) + "THE CASE IS CLOSED, THEN REOPENED", (960, 380))
add(1, 86.36, 89.50, "Date", fade(0.35, 0.40) + "2021", (960, 300))
add(1, 86.66, 89.50, "Small", fade(0.55, 0.40) + "GAUME  ·  EPFL     PUZRIN  ·  ETH ZURICH", (960, 380))
add(1, 103.42, 107.40, "Date", fade(0.35, 0.40) + "2022  ·  NEW EXPEDITION", (960, 300))
add(1, 103.72, 107.40, "Small", fade(0.55, 0.40) + "SLAB AVALANCHES FILMED AT THE PASS", (960, 380))

# --- disclaimers (honesty layer), top right
for (s0, e0, img, mo, disc) in SHOTS:
    if not disc:
        continue
    txt = disc.replace("—", "-")
    add(3, s0 + 0.45, min(e0 - 0.15, s0 + 5.5), "Tag", fade(0.55, 0.45) + txt.upper(), (1462, 172))

# --- end card
add(2, TOTAL - 3.2, TOTAL - 0.15, "End", fade(0.55, 0.75) + "FACT PULSE", (960, 470))
add(2, TOTAL - 2.9, TOTAL - 0.15, "Mid", fade(0.75, 0.75) + "STAY CURIOUS.  KEEP EXPLORING.", (960, 570))

# --- burned subtitles (layer 5, on top)
for c in CAPS:
    txt = r"\N".join(c["lines"])
    add(5, c["start"], c["end"], "Sub", fade(0.10, 0.10) + txt)

ass_path = os.path.join(BASE, "overlay.ass")
with open(ass_path, "w") as f:
    f.write(HEAD + "\n".join(ev) + "\n")
print("== overlay.ass written:", len(ev), "events,", len(CAPS), "captions")

# ------------------------------------------------------------------ SRT deliverable
def srt_ts(sec):
    ms = int(round(sec * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


with open(os.path.join(ROOT, "deliverables", "Roman_Urdu_Subtitles.srt"), "w") as f:
    for i, c in enumerate(CAPS, 1):
        f.write(f"{i}\n{srt_ts(c['start'])} --> {srt_ts(c['end'])}\n")
        f.write("\n".join(c["lines"]) + "\n\n")
print("== SRT written")


# ------------------------------------------------------------------ render
def run(cmd):
    p = subprocess.run(cmd, capture_output=True, text=True)
    if p.returncode != 0:
        raise RuntimeError(" ".join(map(str, cmd))[:300] + "\n" + p.stderr[-2500:])
    return p


def main():
    snow = os.path.join(BASE, "snow_loop.mp4")
    if not os.path.exists(snow):
        snow = make_snow()

    names = []
    for i, (s, e, img, mo, disc) in enumerate(SHOTS):
        name = f"shot{i:02d}"
        out = os.path.join(CLIPS, name + ".mp4")
        names.append(out)
        if os.path.exists(out):
            print(f"   skip {name}")
            continue
        d = e - s
        print(f"   render {name}  {img:26s} {mo:10s} {d:5.2f}s")
        render_shot(name, img, d, mo, snow)

    # concat (stream copy: identical encoding params)
    lst = os.path.join(BASE, "shots.txt")
    with open(lst, "w") as f:
        for n in names:
            f.write(f"file '{n}'\n")
    silent = os.path.join(BASE, "video_silent.mp4")
    run([FF, "-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0",
         "-i", lst, "-c", "copy", silent])

    # final: burn overlays + subtitles, mux audio
    final = os.path.join(ROOT, "deliverables", "Final_Dyatlov_Mystery_Video.mp4")
    vf = (f"scale={W}:{H}:force_original_aspect_ratio=decrease,"
          f"pad={W}:{H}:(ow-iw)/2:(oh-ih)/2:color=black,setsar=1,"
          f"ass={ass_path}:fontsdir={FONTS},"
          f"fade=t=in:st=0:d=0.9,fade=t=out:st={TOTAL-1.4:.2f}:d=1.35,"
          f"scale=in_range=full:out_range=tv,format=yuv420p")
    run([FF, "-hide_banner", "-loglevel", "error", "-y",
         "-i", silent,
         "-i", os.path.join(ROOT, "audio", "final_mix.m4a"),
         "-vf", vf, "-map", "0:v", "-map", "1:a",
         "-c:v", "libx264", "-preset", "medium", "-crf", "19",
         "-profile:v", "high", "-level", "4.1", "-pix_fmt", "yuv420p",
         "-r", str(FPS), "-g", "60", "-bf", "2",
         "-c:a", "copy", "-movflags", "+faststart",
         "-t", f"{TOTAL:.3f}", final])
    print("== final written:", final)


if __name__ == "__main__":
    main()
