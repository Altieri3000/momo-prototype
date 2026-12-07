# MoMo V2 prototype: script, build spec and casting (APPROVED by Eugenio, 7 Dec 2026)

## 0. Final decisions (approved 7 Dec 2026, 18:46 UTC+8)
- **Voices:** MoMo = Alice (Xb7hH8MSUJpSbSDYk0k2). Producer = Charlie (IKne3meq5aSn9XLyUdCD). Only these two speak.
- **Lines (generated, one take each, 255 credits):** M-01, M-02, M-03, P-01 and M-04. No Team-row lines; Team (07) is silent.
- **Audio files (audio/):** m-01-on-it.mp3 1.91 s · m-02-answer.mp3 7.65 s · m-03-confirm.mp3 2.46 s · p-01-loop-intro.mp3 3.06 s · m-04-back.mp3 2.74 s.
- **Loop:** audio/loop-92bpm.mp3 is a **25 s silent placeholder** (see audio/LOOP-TODO.txt). Eugenio will send the real 92 BPM bounce, which replaces it under the same name. Read its duration at runtime.
- **M-01 is voiced** on 03 Working. The band chip there stays THINKING as drawn.
- **MoMo's icon is built as drawn:** white in dark mode, black (ink) in light mode, not lime.
- **Every gap in section 4 is decided.** Those defaults are part of the spec.


Source of truth: Figma file faon24nXUkPvKqdifV8Aze, page "V2" (116:211), read 7 Dec 2026, 18:40 (UTC+8).
Rule: follow the Figma frames and on-screen copy exactly. No extra screens, states or flows. Where Figma doesn't define something, it's listed under "Gaps" with the smallest possible fix.
Frame PNGs (dark + light, 393×852): frames/ (22 frames plus V2-read-me_133-1663.png)

Note: the frame ids have changed since the V1 hand-off notes. Use these:

| # | Frame | Dark | Light | Section |
|---|---|---|---|---|
| O1 | Welcome | 131:745 | 131:793 | 131:814 |
| O2 | Power on | 131:831 | 131:885 | 131:908 |
| O3 | Pairing | 131:931 | 131:1000 | 131:1034 |
| O4 | Connected | 131:1055 | 131:1177 | 131:1212 |
| 01 | Home / MoMo | 133:434 | 133:492 | 133:516 |
| 02 | Listening | 133:548 | 133:641 | 133:668 |
| 03 | MoMo working | 133:720 | 133:794 | 133:818 |
| 04 | MoMo answers | 133:854 | 133:946 | 133:962 |
| 05 | Sub-agent handoff | 133:1018 | 133:1152 | 133:1181 |
| 06 | Conversation (Log tab) | 133:1242 | 133:1345 | 133:1363 |
| 07 | Team | 133:1425 | 133:1564 | 133:1587 |
| — | V2 Read me (legend) | 133:1663 | — | — |

Components: V2/Agent Icon 117:163, V2/Band Status 118:200, V2/Button 118:231, V2/Waveform 118:247, V2/Media Chip 118:364, V2/Status Badge 118:374, V2/Transcript Line 119:185, V2/Result Row 119:209, V2/Team Row 119:264, V2/Tab Bar 119:307, V2/Device 130:976, V2/Step Progress 130:1007, V2/Status Bar 118:194, V2/Top Bar, V2/Talk Button.

---

## 1. The story (as Figma tells it)

One session: **"Morning Slack catch-up"**, SESSION · TODAY 08:14–08:19 · DRIVING.
Setup O1→O4 → Home → the user holds to talk and asks about Slack → MoMo checks with Content Creator and Designer → MoMo answers: three threads, one needs you (Marta, #launch) → the user says yes and asks for the new loop → Producer takes the mic as a guest for one loop → back to MoMo → Log shows the session → Team shows who's doing what.

Figma has no gym scene. It's a driving scenario only, so the script is driving only.

## 2. Interactive script

The user speaks into the real mic (Web Speech API). The user's lines are **not voiced**, which is the same as V1's prototype. Every voiced line is a pre-generated mp3.

| Step | Frame / state | User (trigger) | Voiced response: speaker, exact text | Chars |
|---|---|---|---|---|
| S0 | O1→O4 setup | Taps: SET UP MY BAND → IT’S PULSING → CONNECT; on O4 says “Hey MoMo” | none (Figma defines no reply) | 0 |
| S1 | 01 Home, band CONNECTED, LED off | Holds HOLD TO TALK (or presses Space for the band button, see Gaps) | none | 0 |
| S2 | 02 Listening, band LISTENING, LED green | Says: **“What did I miss on Slack this morning, and is anything urgent before the call?”** Live interim text, timer, waveform from the mic | none | 0 |
| S3 | 03 MoMo working, band THINKING, LED green | Releases, or taps STOP & SEND | **M-01 MoMo:** “On it. Checking with the team.” | 30 |
| S4 | 04 MoMo answers, band SPEAKING, LED green pulsing, 0:00→0:11 | (auto after ~4 s, per “TYPICAL WAIT · ~4S”) | **M-02 MoMo:** “Three threads came in. Content Creator handled two. One needs you: Marta wants a yes on the V2 frames.” | 102 |
| S4b | 04, NEEDS YOU card (MOMO ASKS) | (auto, right after M-02) | **M-03 MoMo:** “Tell Marta yes, ship the V2 frames?” | 35 |
| S5 | 04 → 05 | Says: **“Yes, ship it. Then play me the new loop.”** (the exact Log line), or “yes”, or taps ALLOW | none (MoMo's handoff is shown as text: “Passed the mic to Producer for one loop.”) | 0 |
| S6 | 05 Handoff, GUEST ON AIR, band SPEAKING, 00:00→00:32 | (auto) | **P-01 Producer:** “Here’s loop four, slowed to 92 BPM.” (TTS text: “Here's loop four, slowed to ninety-two BPM.”), then LOOP_04 plays (see Gap G5) | 43 |
| S7 | 01 Home (band SPEAKING), then 06 Log | Taps BACK TO MOMO, or says “MoMo”, or the loop ends | **M-04 MoMo:** “Back with you. Loop saved, Marta has her yes.” | 45 |
| S8 | 06 Log tab, band CONNECTED | Taps the LOG tab (auto-open after M-04, see Gap G6) | none; PLAY SESSION / 0:32 · LOOP_04 chips replay the audio | 0 |
| S9 | 07 Team tab | Taps the TEAM tab | none | 0 |

**Core voiced lines: 5 (M-01…M-04, P-01) ≈ 255 characters ≈ 255 credits** with multilingual v2 at 1 credit per character. That's about a quarter of V1's 961.

**(Not approved, do not build) Team-row previews** (tap a row → that agent says its on-screen status). This is *not* defined in Figma. It's the only way the other three roles get a voice, so it's off unless Eugenio says yes:

| Cue | Speaker | Exact on-screen text (TTS spelling) | Chars |
|---|---|---|---|
| T-MO | MoMo | “Runs your morning. Briefs the team, brings back the point.” | 58 |
| T-DE | Designer | “V2 export is ready. Waiting for your yes.” | 41 |
| T-CC | Content Creator | “Replying to Marta in #launch.” (TTS: “…in launch.”) | 28 |
| T-PR | Producer | “Rendering loop 05 at 92 BPM.” (TTS: “…loop oh-five at ninety-two BPM.”) | 41 |
| T-DV | Developer | “Nothing running.” | 16 |

With the previews: 10 lines ≈ 440 characters ≈ 440 credits. Even with a couple of retakes, that's still well under V1's ~1,000.

Speech matching (simple keyword match, like V1's match.ts):
- S2 ask: any of “slack”, “miss”, “urgent”, “catch up”. If the match fails, the transcript shows Figma's exact sentence (see G2).
- S5 yes: “yes”, “ship it”, “allow”, “play”, “loop”. No: “no”, “deny”.
- Cancel (02/03): “cancel”. Return (05): “momo”, “back”.

## 3. Per-frame build spec

Shared chrome (every frame): status bar “9:41 · 5G · battery”; wordmark “momo” top left. From 01 on, the Band Status chip is top right: “MOMO BAND” + state line. 01, 03, 06 and 07 have the tab bar **MOMO / LOG / TEAM** (active tab = top rule plus brighter label). **02, 04 and 05 have no tab bar** (Figma omits it). Fonts: Inter (body), JetBrains Mono (labels). Tokens: V2 Color Dark/Light (e.g. dark canvas #17191A, text #ECEEF0 / #A1A3A5 / #7D7F80, line #2E3133). Theme: follow the phone's light/dark setting (G9).

### O1 Welcome (131:745 / 131:793)
- Text: “momo” · “SETUP · 1 OF 4” · “MEET MOMO” · “Hi, I’m MoMo.” · “Your boss assistant. Talk to me and I run the team for you, hands-free, with your phone in your pocket.” · buttons “SET UP MY BAND” (primary), “I ALREADY HAVE ONE PAIRED” (secondary).
- Components: Step Progress (1/4), Agent Icon MoMo 160, Button Primary/Secondary.
- Enter: app launch (first visit).
- Leave: SET UP MY BAND → O2. I ALREADY HAVE ONE PAIRED → 01 Home.
- Audio: none.

### O2 Power on (131:831 / 131:885)
- Text: “SETUP · 2 OF 4” · “POWER ON” · “Turn on your MoMo band.” · on the image: “LED PULSING GREEN = READY TO PAIR” · steps “01 Hold the button on the right pod for 3 seconds.” / “02 Wait until the light pulses green.” · button “IT’S PULSING” · footnote “NO LIGHT? CHARGE THE BAND FOR 10 MIN”.
- Components: Step Progress 2/4, Device (LED pulsing green), Button Primary.
- Enter: O1. Leave: IT’S PULSING → O3. Audio: none.

### O3 Pairing (131:931 / 131:1000)
- Text: “SETUP · 3 OF 4” · “PAIR WITH THIS PHONE” · “Bluetooth found your band.” · strip “BLUETOOTH ON · SCANNING 3 M” · card “NEARBY · 1 FOUND”, “MoMo band”, “ID 2F4A · SIGNAL STRONG”, “Ready to pair”, button “CONNECT” · “Looking for other bands…” (3-dot loader) · button “MY BAND ISN’T LISTED”.
- Components: Step Progress 3/4, Device thumbnail, Button Primary/Secondary.
- Enter: O2. Leave: CONNECT → O4. MY BAND ISN’T LISTED → inert (G1). Audio: none.

### O4 Connected (131:1055 / 131:1177)
- Text: “SETUP · 4 OF 4” · “CONNECTED” · “Your band is linked.” · grid “BAND MoMo band / BATTERY 82% / SIGNAL Strong” · card “QUICK VOICE CHECK”, “Say “Hey MoMo”.”, waveform (lime), “HEARD: “HEY MOMO” ✓” · button “DONE”.
- Components: Step Progress 4/4, Device (LED green), Agent Icon MoMo (small), Waveform, Button Primary.
- Enter: O3. On entry the mic opens. When it hears “hey momo” (or any speech), the “HEARD…” line appears. Figma shows only that heard state, so it's hidden until then.
- Leave: DONE → 01. Audio: none.

### 01 Home / MoMo (133:434 / 133:492)
- Text: band chip “MOMO BAND / CONNECTED · 82%” · “BOSS ASSISTANT” · “MoMo” · “Ready. Nothing needs you right now.” · grid “STATE Standing by / BAND Linked · 82% / LAST Recap 08:02” · talk plate “HOLD TO TALK” + “on your MoMo band, or hold here” · tabs (MOMO active).
- Components: Top Bar, Band Status=Connected (LED off), Agent Icon MoMo 160, Talk Button (with band render), Tab Bar.
- Enter: O1 (already paired), O4 DONE, MOMO tab.
- Leave: press-and-hold on the talk plate → 02. MOMO, LOG and TEAM tabs.
- Audio: none.

### 02 Listening (133:548 / 133:641)
- Text: band chip “LISTENING · 82%” · context strip “DRIVING · HANDS-FREE · SCREEN DIMS IN 5S” · “MOMO IS LISTENING” · live transcript, final part “What did I miss on Slack this morning, and is anything urgent” + interim (grey) “before the call…” + lime caret · timer “00:07” · buttons “✕ CANCEL” / “■ STOP & SEND” · “OR SAY “CANCEL””.
- Components: Band Status=Listening (LED green), Agent Icon MoMo, Transcript (final + interim), Waveform (live mic), Button Secondary/Primary. No tab bar.
- Enter: hold on 01.
- Leave: release, or STOP & SEND → 03. CANCEL or saying “cancel” → 01.
- Audio: none (mic only).
- “SCREEN DIMS IN 5S” is shown as text only; no dimming state exists in Figma.

### 03 MoMo working (133:720 / 133:794)
- Text: band chip “THINKING · 82%” · “YOU · 08:14:02” · “What did I miss on Slack this morning, and is anything urgent before the call?” · 3-dot loader · “On it. Checking with the team.” · Content Creator + Designer icons (16) “Asking Content Creator and Designer…” · “TYPICAL WAIT · ~4S” · “SAY “CANCEL” TO STOP” · tabs (MOMO active).
- Components: Band Status=Thinking, Transcript Line (You), Agent Icon MoMo + two 16 px agent icons, Tab Bar.
- Enter: from 02. Leave: auto after ~4 s → 04. “cancel” → 01.
- Audio: M-01.

### 04 MoMo answers (133:854 / 133:946)
- Text: band chip “SPEAKING · 82%” · “MOMO · SPEAKING” · “0:06 / 0:11” (live) · synced transcript “Three threads came in. Content Creator handled two. One needs you: Marta wants a yes on the V2 frames.” (spoken words light up, the rest grey) · result card “VIA CONTENT CREATOR · SLACK” ↗, “3 Slack threads”, “1 needs you · 2 handled by Content Creator”, row “#launch · Marta: OK to ship the V2 frames? · NEEDS YOU” · ask card (amber top rule) “NEEDS YOU · MOMO ASKS”, “Tell Marta yes, ship the V2 frames?”, “Content Creator replies in #launch as you.”, buttons “DENY” / “ALLOW”, “OR SAY “YES” / “NO””.
- Components: Band Status=Speaking (LED pulsing, rings), Agent Icon MoMo, progress rule, Result Row, Status Badge=Needs you (amber), Buttons. No tab bar.
- Enter: from 03. M-02 plays, then M-03. Mic opens after M-03.
- Leave: “yes…” / ALLOW → 05. “no” / DENY → 01 Home, silent (G4). ↗ on the card: inert (G1).
- Audio: M-02, M-03.

### 05 Sub-agent handoff (133:1018 / 133:1152)
- Text: band chip “SPEAKING · 82%” · “MOMO · STILL IN CHARGE” · “Passed the mic to Producer for one loop.” · dashed guest card “GUEST ON AIR”, “00:24 / 00:32” (live), Producer icon 64, “Producer”, “MUSIC · ABLETON LIVE”, “”Here’s loop four, slowed to 92 BPM.”” · violet waveform · chips “▶ REPLAY LOOP_04”, “↗ OPEN IN ABLETON” · button “↵ BACK TO MOMO” · “OR SAY “MOMO” · RETURNS BY ITSELF WHEN THE LOOP ENDS”.
- Components: Band Status=Speaking, Agent Icon MoMo + Producer 64, Waveform (Producer colour), Media Chip ×2, Button Primary. No tab bar.
- Enter: from 04 (yes). P-01 plays, then the loop (32 s total on the timer).
- Leave: BACK TO MOMO, saying “MoMo”, or loop end → 01 Home + M-04 → 06 Log (G6). REPLAY LOOP_04 replays the loop. OPEN IN ABLETON: inert (G1).
- Audio: P-01 + LOOP_04 (G5); M-04 on exit.

### 06 Conversation / Log tab (133:1242 / 133:1345)
- Text: band chip “CONNECTED · 82%” · “SESSION · TODAY 08:14–08:19 · DRIVING” · “Morning Slack catch-up” · chip “▶ PLAY SESSION · 5:12” · log:
  - “YOU · 08:14:02” “What did I miss on Slack this morning, and is anything urgent?”
  - “MOMO · 08:14:09” “Three threads. Content Creator handled two. Marta wants a yes on the V2 frames.” + chip “↗ OPEN 3 THREADS”
  - “YOU · 08:14:31” “Yes, ship it. Then play me the new loop.”
  - “PRODUCER · GUEST · 08:15:40” “Here’s loop four, slowed to 92 BPM.” + chip “▶ 0:32 · LOOP_04”
  - “MOMO · 08:16:15” “Back with you. Loop saved, Marta has her yes.”
  - tabs (LOG active).
- Components: Band Status=Connected, Transcript Line (You / MoMo / Producer guest), Media Chip ×3, Tab Bar.
- Enter: LOG tab, or auto after M-04 (G6). Leave: tabs.
- Audio: “0:32 · LOOP_04” replays P-01 and the loop. PLAY SESSION → agent lines in order (G7). OPEN 3 THREADS: inert (G1).
- The log shows Figma's text even where it differs from the spoken line (see Copy differences).

### 07 Team (133:1425 / 133:1564)
- Text: band chip “CONNECTED · 82%” · “Team” · “5 ACTIVE” · lead card: MoMo, “LEAD” badge, “BOSS ASSISTANT”, “Runs your morning. Briefs the team, brings back the point.” · “REPORTS TO MOMO · 4” · rows:
  - Designer · FIGMA · “V2 export is ready. Waiting for your yes.” · NEEDS YOU (amber)
  - Content Creator · SLACK & POSTS · “Replying to Marta in #launch.” · WORKING (green)
  - Producer · MUSIC · “Rendering loop 05 at 92 BPM.” · WORKING
  - Developer · CODE & PLUGINS · “Nothing running.” (grey) · IDLE
  - tabs (TEAM active).
- Components: Agent Icon (MoMo 50, others 40), Status Badge (Lead / Needs you / Working / Idle), Team Row ×4, Tab Bar.
- Enter: TEAM tab. Leave: tabs.
- Audio: none (silent).

## 4. Gap defaults (APPROVED; build exactly this)

- **G1 Dead buttons, all inert** (no navigation, no new screens): MY BAND ISN’T LISTED (O3), ↗ on the Slack card (04), OPEN IN ABLETON (05), OPEN 3 THREADS (06). A press state is fine.
- **G2 Speech fallback:** no chips and no typed input. If the mic is unavailable, permission is denied, or the words don't match, **releasing the talk button still runs the scripted turn**. The transcript on 02 types out Figma's exact sentence (“What did I miss on Slack this morning, and is anything urgent before the call…” with interim styling), then 03 follows. On 04, ALLOW/DENY are the fallback for yes/no. On 05, BACK TO MOMO is the fallback.
- **G3 M-01 plays on 03** (“On it. Checking with the team.”). The band chip stays THINKING. 03 moves to 04 about 4 s after entry, or when M-01 ends if that's later.
- **G4 DENY / “no” on 04:** go back to **01 Home silently**.
- **G5 Loop:** P-01, then audio/loop-92bpm.mp3 (placeholder for now). The timer on 05 counts the whole guest segment (P-01 + loop) up to its total, shown as mm:ss / mm:ss. The loop ending triggers the return (G6).
- **G6 Return from 05:** BACK TO MOMO, saying “MoMo”, or the loop ending → go to **01 Home** and play **M-04** with the Band Status chip set to **SPEAKING · 82%** (LED pulsing, rings). Home's copy stays exactly as drawn. When M-04 ends: chip → CONNECTED · 82%, then **auto-open 06 Log** (LOG tab active).
- **G7 PLAY SESSION · 5:12 (06):** plays the agent lines in order: M-02 → M-03 → P-01 → loop → M-04. The label stays “PLAY SESSION · 5:12” as designed. Tap again to stop. “0:32 · LOOP_04” plays P-01 + loop. REPLAY LOOP_04 (05) replays the loop.
- **G8 The band button:** on desktop, **holding the Space bar** works like holding the talk plate. On phones, the plate is the only way in.
- **G9 Theme:** follow the system setting (prefers-color-scheme), with no toggle UI. Every screen exists in both modes.
- **G10 Setup:** show O1–O4 on the **first visit only** (stored in localStorage). Add a reset link: `/v2/?reset` clears the stored state and starts at O1, for pitch re-runs.

## 5. Things in the Figma file that change the plan

1. **Only MoMo and Producer speak** in the Figma flow. Content Creator, Designer and Developer never take the mic; they appear only as text (03, 04, 07). Decided: they stay silent in V2.
2. **No gym scene:** the whole V2 flow is driving (08:14–08:19). The script follows that.
3. **No chips or typed input in V2**, unlike V1 (G2).
4. **MoMo's icon is white (dark) / ink (light)** on every screen, but the Read me legend lists MoMo as lime #C6F24E / #A3D41A. The only lime is the O4 waveform and the transcript caret. I'll build it as drawn (white/ink); worth confirming with Pixel.
5. **Copy differences between frames** (built exactly as each frame shows):
   - The user's question: 02/03 “…anything urgent before the call?”; 06 Log “…anything urgent?”
   - MoMo's answer: 04 (spoken, M-02) “Three threads came in. Content Creator handled two. One needs you: Marta wants a yes…”; 06 Log “Three threads. Content Creator handled two. Marta wants a yes…”
   - Producer: 05/06 “loop four … LOOP_04”; 07 Team “Rendering loop 05” (a later state, fine).
   - 04's timer says 0:11 total. M-02 + M-03 should land around 10–11 s at a normal pace, which fits.
6. **Frame ids differ** from the earlier hand-off list (121:222 etc. are gone; use the table above). There's also an O1–O4 setup flow that V1 didn't have.
7. **Recording (red) and Urgent (amber) LED states** appear only in the legend, not on any screen, so the prototype won't use them. The amber shows only as the NEEDS YOU badges.

## 6. Final casting

| Role | Voice | voice_id | Settings (multilingual v2) |
|---|---|---|---|
| MoMo (lead) | Alice: British F, clear, professional | Xb7hH8MSUJpSbSDYk0k2 | stability 0.7, similarity 0.8, style 0, speaker boost, speed 1.0 (steadier) |
| Producer (guest) | Charlie: Australian M, deep, energetic | IKne3meq5aSn9XLyUdCD | stability 0.4, similarity 0.8, style 0.3, speaker boost, speed 1.05 (looser) |

Content Creator, Designer and Developer have no voice in V2 (text only, as in Figma).

## 7. Generated audio (ElevenLabs flow 5Ro4TA0Nj6fdtxmQZIyM, 7 Dec 2026 18:47 UTC+8)

| Cue | File | Speaker | TTS text | Chars / credits | Duration |
|---|---|---|---|---|---|
| M-01 | audio/m-01-on-it.mp3 | MoMo | On it. Checking with the team. | 30 | 1.91 s |
| M-02 | audio/m-02-answer.mp3 | MoMo | Three threads came in. Content Creator handled two. One needs you: Marta wants a yes on the V2 frames. | 102 | 7.65 s |
| M-03 | audio/m-03-confirm.mp3 | MoMo | Tell Marta yes, ship the V2 frames? | 35 | 2.46 s |
| P-01 | audio/p-01-loop-intro.mp3 | Producer | Here's loop four, slowed to ninety-two BPM. (on screen: “Here’s loop four, slowed to 92 BPM.”) | 43 | 3.06 s |
| M-04 | audio/m-04-back.mp3 | MoMo | Back with you. Loop saved, Marta has her yes. | 45 | 2.74 s |
| LOOP | audio/loop-92bpm.mp3 | (music) | SILENT PLACEHOLDER, to be replaced | 0 | 25.05 s |

**Total: 255 credits** (V1 was 961). M-02 + M-03 = 10.1 s, which matches 04's “0:11”. Logs: generations.tsv, durations.txt.
