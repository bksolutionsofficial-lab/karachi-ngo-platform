# Fact Pulse — The Dyatlov Pass Mystery

Production package for the Fact Pulse mini-documentary (Roman Urdu, ~2:09, 1920×1080, 30 fps).

## Deliverables → `deliverables/`

| File | What it is |
|---|---|
| `Final_Dyatlov_Mystery_Video.mp4` | Finished film. H.264 High @ 1080p30, BT.709, −14 LUFS, faststart |
| `Dyatlov_Mystery_Thumbnail.jpg` | 1280×720 thumbnail, “9 LOGON KA RAAZ?” |
| `Final_Voiceover.mp3` | Narration only, no music, −16 LUFS |
| `Roman_Urdu_Subtitles.srt` | 32 synchronised caption blocks |
| `YouTube_SEO_Package.txt` | Titles, description, tags, pinned comment, settings |
| `Research_Sources.txt` | Every claim mapped to a graded source |
| `Video_Script.txt` | Narration, segmented, with speaking notes |
| `Three_Followup_Video_Ideas.txt` | Growth strategy, next 3 topics, community post, teaser |
| `Production_Notes.txt` | QC results, build method, honest limitations |

Start with `Production_Notes.txt` — it documents what was verified and where the limits are.

## Rebuilding

Source assets are in `images/` (scene plates), `audio/` (narration segments, mix), `fonts/`, and `build/` (scripts, `timing.json`, `overlay.ass`).

```bash
python3 build/build_audio.py      # narration timeline + score + SFX + mix  -> timing.json
python3 build/build_video.py      # renders shots, burns overlays + subs, muxes the master
python3 build/build_thumbnail.py  # three thumbnail concepts, exports the selected one
```

Requires `pillow`, `numpy`, `fonttools`, `brotli`, `imageio-ffmpeg`.
`build_video.py` is deterministic and renders ~32 shots (~10 min on 2 cores).
Regenerable intermediates (`build/clips/`, `build/snow_loop.mp4`, `build/video_silent.mp4`) are not checked in and are recreated on demand.

## Two decisions worth knowing

1. **All visuals are AI-generated recreations** and are labelled on screen (`AI RECREATION`, `SCHEMATIC MAP`, `SCIENTIFIC VISUALISATION`, `ILLUSTRATIVE — NO REAL DOCUMENTS SHOWN`). No real photographs or stock footage are used, so there is no licensing exposure.
2. **The music is synthesised from scratch** for this video, so there is no Content ID risk.

The case is presented as *most probably* a slab avalanche (2020 Russian inquiry, Gaume & Puzrin 2021/2022) — never as solved. What remains unexplained is stated in the video.
