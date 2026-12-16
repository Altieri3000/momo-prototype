# MoMo — pitch prototype

A voice-first phone prototype of MoMo, the neckband concept. The phone microphone stands in for the band. Super Sloth, Mr Huddle, Pixel and Pharell answer with the pre-rendered lines from the pitch film. Nothing is sent to a server, and there are no API keys.

On a phone the app is the screen. On a wider window it sits inside an iPhone frame.

Live demo, once Pages is enabled: <https://altieri3000.github.io/momo-prototype/>

V2, the driving session from the Figma frames, is at <https://altieri3000.github.io/momo-prototype/v2/>. The first visit walks through band setup. `/v2/?reset` starts that walk again. V1 is unchanged.

V3, the n1 showcase (Dark Midjourney and Light Nothing), is at <https://altieri3000.github.io/momo-prototype/v3/>. The first visit pairs the band, then Home plays three scripted lines. `/v3/?reset` starts pairing again. A control above the phone switches skins. V1 and V2 are unchanged.

## Run locally

```bash
npm install
npm run dev
```

Open <http://localhost:5173>. The first tap unlocks audio (required on iPhone).

```bash
npm test          # intent matching
npm run build
npm run preview   # http://localhost:4173/momo-prototype/
```

The production build uses base path `/momo-prototype/` so asset URLs match GitHub Pages. The dev server uses `/`.

## Deploy

Pushing `main` runs `.github/workflows/pages.yml`, which tests, builds, and deploys with GitHub Actions.

**One-time setting the repo owner must flip:** GitHub → **Settings → Pages → Build and deployment → Source: GitHub Actions**. Until that is set, the workflow has nowhere to publish. The first successful run creates the `github-pages` environment.

## On stage

1. Open the link in **Safari** on the iPhone (in-app browsers often block the mic). Tap **Tap to start**.
2. Allow the microphone when asked. If you deny it, or the browser has no speech recognition, the prompts and the keyboard still run every flow.
3. Hold the white button to talk, or tap it to leave the mic open and tap again to stop. Saying **MoMo** (or tapping the band) is the wake flash, then it listens.
4. The highlighted prompt is the suggested next line. Any chip works at any time. You can also type a line.
5. **Reset** (header, or Settings) clears the session. **Mute** ignores the mic but leaves the chips live.
6. Add to Home Screen for a full-screen icon (the manifest and apple touch icon are included).

Desktop: hold the space bar to talk, when you are not typing.

### What to say

Matching is forgiving. Names are optional on a follow-up.

| Flow | Try | What you hear |
| --- | --- | --- |
| A Morning | “What’s today?”, “calendar”, “any mail” | Sloth: two emails, then studio block **14:00** and call **16:30** |
| A Slack | “Slack”, “Huddle”, “button radius” | Sloth hands off to Mr Huddle |
| B Studio | “Darker hats from bar 9”, “Ableton” | Pharell arms the clip |
| B Loop | “Loop the last 8 bars” | Pharell loops bars 9–16 |
| C Figma | “Send this loop to Pixel”, “Figma” | Pharell bounces it, Pixel accepts |
| D Mail | “Read the email from Kina” | Sloth reads it out |
| D Draft | “Reply that I’m in, but draft it”, then “Send” | Read-back, then sent. Cancel works too |
| E Memory | “Play the acid loop from Tuesday” | Pharell finds Tuesday’s bounce |
| Retrieval | “What did Pixel make?” | The cover handoff if Pixel already has it, otherwise the saved altar study |

Unrecognised speech gets a short “didn’t catch that”, spoken with the browser voice and shown on screen. “Don’t save this”, “Forget the last minute”, and “Mute” also work.

## What the band shows

The LED on the neckband follows the same states as the film: dim white idle, white flash on wake, green while listening, thinking, or speaking (the glow tracks the reply), red while the recording cue is on, amber while a draft is waiting for send, a dim red dot when muted, and a hollow ring in private mode. The waveform is the live mic while you talk, and the reply’s audio while an agent speaks.

Timeline keeps this session’s conversations and outputs, plus a small sample library (the Tuesday acid loop, a drums clip, Pixel’s altar study). Private mode stops new things being kept. Reset puts the sample library back and clears the session.

## Stack

Vite, React, TypeScript. Speech is the browser Web Speech API (`webkitSpeechRecognition` on iOS Safari and Chrome). Replies are the files in `public/audio/`. No network calls after the page loads, apart from the webfonts.
