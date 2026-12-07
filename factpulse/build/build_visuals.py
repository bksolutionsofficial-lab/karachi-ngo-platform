#!/usr/bin/env python3
"""FACT PULSE — visual assets: animated snow overlay + per-shot motion clips."""
import os, subprocess, math, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

BASE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(BASE)
IMG = os.path.join(ROOT, "images")
TMP = os.path.join(BASE, "clips")
FF = __import__("imageio_ffmpeg").get_ffmpeg_exe()
W, H, FPS = 1920, 1080, 30
os.makedirs(TMP, exist_ok=True)


def run(cmd):
    p = subprocess.run(cmd, capture_output=True, text=True)
    if p.returncode != 0:
        raise RuntimeError(" ".join(map(str, cmd))[:400] + "\n" + p.stderr[-2500:])
    return p


# ------------------------------------------------------------------ snow overlay
def make_snow():
    """10 s seamless loop of soft falling snow, black background, screen-blended later."""
    SW, SH, NF = 480, 270, 300
    DUR = NF / FPS
    rng = np.random.default_rng(7)
    N = 150
    x = rng.uniform(0, SW, N)
    y = rng.uniform(0, SH, N)
    vy = rng.uniform(14, 46, N)          # px/s downward
    vx = rng.uniform(-26, 8, N)          # wind push
    r = rng.uniform(0.6, 2.2, N)
    br = rng.uniform(0.35, 1.0, N)
    flick = rng.uniform(0.6, 1.6, N)
    outdir = os.path.join(BASE, "snow_frames")
    os.makedirs(outdir, exist_ok=True)
    for f in range(NF):
        t = f / FPS
        img = Image.new("L", (SW, SH), 0)
        d = ImageDraw.Draw(img)
        for i in range(N):
            px = (x[i] + vx[i] * t) % SW
            py = (y[i] + vy[i] * t) % SH
            rad = r[i] * (1 + 0.25 * math.sin(t * flick[i] + i))
            d.ellipse([px - rad, py - rad, px + rad, py + rad], fill=int(255 * br[i]))
        img = img.filter(ImageFilter.GaussianBlur(0.7))
        img.save(os.path.join(outdir, f"snow_{f:04d}.png"))
    out = os.path.join(BASE, "snow_loop.mp4")
    run([FF, "-hide_banner", "-loglevel", "error", "-y", "-framerate", str(FPS),
         "-i", os.path.join(outdir, "snow_%04d.png"),
         "-vf", "scale=1920:1080:flags=bicubic,gblur=sigma=2.2,format=gray",
         "-c:v", "libx264", "-crf", "20", "-pix_fmt", "gray", "-t", f"{DUR:.3f}", out])
    for fn in os.listdir(outdir):
        os.remove(os.path.join(outdir, fn))
    os.rmdir(outdir)
    print("   snow loop", DUR, "s")
    return out


# ------------------------------------------------------------------ shot render
# plates that are intentionally moody but graded too dark to read on mobile
LIFT = {
    "13_tent_cut_detail.png": 0.075,
    "12_cedar_fire.png": 0.105,
    "08_katabatic_wind.png": 0.055,
    "06_evidence_archive.png": 0.045,
    "15_archive_cold_room.png": 0.055,
}


def render_shot(name, img, dur, motion, snow, grade=None):
    """Render one still into a moving 1920x1080 clip with grade, vignette, grain, snow."""
    n = max(2, int(round(dur * FPS)))
    src = os.path.join(IMG, img)
    b = -0.012 + LIFT.get(img, 0.0)
    if grade is None:
        grade = f"eq=contrast=1.07:saturation=0.90:brightness={b:.3f}"
    z, x, y = motion_expr(motion, n)
    vf = (
        f"scale=2400:1350:flags=lanczos,"
        f"zoompan=z='{z}':x='{x}':y='{y}':d={n}:s={W}x{H}:fps={FPS},"
        f"{grade},"
        f"vignette=angle=PI/4.6:mode=forward,"
        f"unsharp=5:5:0.45:5:5:0.0,"
        f"noise=alls=4:allf=t+u,"
        f"format=yuv444p"
    )
    # blend the snow luminance directly into the luma plane; doing this in
    # yuv420p corrupts chroma and turns the whole frame purple.
    fc = (
        f"[0:v]{vf}[v];"
        f"[1:v]scale={W}:{H},format=yuv444p,extractplanes=y[sn];"
        f"[v][sn]blend=all_mode=lighten:all_opacity=0.55,format=yuv444p,format=yuv420p[out]"
    )
    out = os.path.join(TMP, f"{name}.mp4")
    run([FF, "-hide_banner", "-loglevel", "error", "-y",
         "-loop", "1", "-framerate", str(FPS), "-t", f"{dur:.3f}", "-i", src,
         "-stream_loop", "-1", "-i", snow,
         "-filter_complex", fc, "-map", "[out]",
         "-t", f"{dur:.3f}",
         "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
         "-pix_fmt", "yuv420p", "-r", str(FPS), out])
    return out, dur


def motion_expr(kind, n):
    """Return zoompan z/x/y expressions for a given motion."""
    cx = "iw/2-(iw/zoom/2)"
    cy = "ih/2-(ih/zoom/2)"
    p = f"(on/{n})"
    if kind == "in":            # slow push in
        return f"1.02+0.14*{p}", cx, cy
    if kind == "out":           # slow pull out
        return f"1.16-0.14*{p}", cx, cy
    if kind == "in_low":        # push in, framed low
        return f"1.04+0.10*{p}", cx, f"(ih*0.56)-(ih/zoom/2)"
    if kind == "in_high":
        return f"1.04+0.10*{p}", cx, f"(ih*0.42)-(ih/zoom/2)"
    if kind == "right":         # traverse to the right
        return f"1.12+0.03*{p}", f"(iw-iw/zoom)*{p}", cy
    if kind == "left":
        return f"1.12+0.03*{p}", f"(iw-iw/zoom)*(1-{p})", cy
    if kind == "drift_up":
        return f"1.10+0.05*{p}", cx, f"(ih-ih/zoom)*(1-{p})"
    if kind == "drift_down":
        return f"1.10+0.05*{p}", cx, f"(ih-ih/zoom)*{p}"
    if kind == "slow":
        return f"1.03+0.05*{p}", cx, cy
    return f"1.05+0.08*{p}", cx, cy


if __name__ == "__main__":
    print("== snow overlay")
    snow = make_snow()
    print("   ready:", snow)
