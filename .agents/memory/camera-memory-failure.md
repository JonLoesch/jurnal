---
name: camera-memory-failure
description: "Intermittent \"failed due to memory\" / reload-from-scratch after taking a photo on his Android phone; the debug steps he asked me to keep (ask for \"the memory debug instructions\")"
metadata:
  node_type: memory
  type: project
  originSessionId: 8fd099b2-31d7-4a52-ad12-8e128c380b2c
  modified: 2026-11-28T16:41:01.252Z
---

Reported 2026-11-24: after "Take a photo" (camera capture), the PWA sometimes loads from scratch and shows "failed due to memory". Once it starts, clearing apps doesn't fix it. No pattern found yet. Not reproduced by me (no device).

2026-11-27: the Multica app's login now does the same (the app resets when it loses focus), so the cause is probably phone-wide (Android killing backgrounded apps: the "Don't keep activities" or "Background process limit" developer options, low RAM, battery/RAM-saving settings) rather than Jurnal code. Checked the same day: "Don't keep activities" is off; the phone has 3.6 GB RAM with 2.8 GB used on average, and no app hogs it (Android OS 1.0 GB, then ~100–190 MB each). So it's a small-RAM phone evicting backgrounded apps; the durable Jurnal fix is to not leave the app (in-page camera). "Background process limit" is Standard. But the 3-hour view showed Android OS alone at 2.2 GB (1.0 GB over 1 day): the system itself had grown, which fits "once it starts, clearing apps doesn't fix it". Next step suggested: reboot, then see whether it recurs and how fast Android OS grows. He rebooted 2026-11-27; result not reported yet. A Multica ticket (via the multica-phone tangent, notes/areas/ai-workflow) tracks buying a new phone; the in-page camera pitch was offered and not taken up.

Hypotheses: Android discards the PWA while the camera is open (the picked photo and typed text are lost); or a page keeps failing because it loads something huge (an oversized photo in the feed); or the phone is simply out of RAM. `shrink()` in `src/app/photo-input.tsx` decodes the full camera image (~50 MB bitmap), which could be a separate crash. Mitigation shipped: `DraftTextarea` keeps unsent text in localStorage (commit 675f1fd). Bigger fix if it keeps happening: in-page camera via getUserMedia instead of the camera app.

**The memory debug instructions** (what he means when he asks for them): 
- Phone, right after it fails: (1) open the site in a normal Chrome tab instead of the installed app and compare; (2) check whether other pages load or only that jurnal page; (3) check free RAM (Developer options → Memory); a reboot may be the fix.
- Computer: phone Developer options → USB debugging, plug in, desktop Chrome `chrome://inspect#devices`, approve on the phone, "inspect" the Jurnal page or installed app, reproduce, read Console and Network (look for a huge photo response). `chrome://crashes` on the phone lists crashes.
- Optional build: an in-app "last error" log on the settings page; I'd do the cable route first.
- Possible server-side check (only if he asks, it touches production): look for unusually large photos in the failing jurnal.

**Why:** he wants to be able to ask for these later without re-explaining. **How to apply:** when he asks for the memory debug instructions, give the steps above and ask what he saw.
