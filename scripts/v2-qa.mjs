import { spawn } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'

const PORT = 9333
const BASE = process.env.QA_BASE || 'http://127.0.0.1:5173'
const OUT = new URL('../design/v2/qa/', import.meta.url)

const FRAMES = [
  ['welcome', 'O1-welcome'],
  ['power', 'O2-power-on'],
  ['pairing', 'O3-pairing'],
  ['connected', 'O4-connected'],
  ['home', '01-home'],
  ['listening', '02-listening'],
  ['working', '03-momo-working'],
  ['answers', '04-momo-answers'],
  ['handoff', '05-handoff'],
  ['log', '06-conversation'],
  ['team', '07-team'],
]

const chrome = spawn('google-chrome', [
  '--headless=new',
  '--disable-gpu',
  '--hide-scrollbars',
  '--no-sandbox',
  '--disable-dev-shm-usage',
  `--remote-debugging-port=${PORT}`,
  '--window-size=393,852',
  '--force-device-scale-factor=1',
  `--user-data-dir=/tmp/chrome-v2-qa-${PORT}`,
], { stdio: 'ignore' })

let seq = 0
const pending = new Map()
let browser

function send(method, params = {}, sessionId) {
  const id = ++seq
  const payload = { id, method, params }
  if (sessionId) payload.sessionId = sessionId
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject })
    browser.send(JSON.stringify(payload))
  })
}

async function ready() {
  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`)
      if (res.ok) return res.json()
    } catch {
      /* chrome still booting */
    }
    await delay(200)
  }
  throw new Error('Chrome did not open a debugging port')
}

async function shot(page, url, scheme) {
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-color-scheme', value: scheme }],
  }, page)
  await send('Page.navigate', { url }, page)
  await send('Runtime.evaluate', {
    expression: 'document.fonts.ready.then(() => document.body && document.querySelector(".phone"))',
    awaitPromise: true,
  }, page)
  await delay(250)
  const { data } = await send('Page.captureScreenshot', {
    format: 'png',
    fromSurface: true,
    clip: { x: 0, y: 0, width: 393, height: 852, scale: 1 },
  }, page)
  return Buffer.from(data, 'base64')
}

const version = await ready()
browser = new WebSocket(version.webSocketDebuggerUrl)
await new Promise((resolve) => { browser.addEventListener('open', resolve) })
browser.addEventListener('message', (event) => {
  const message = JSON.parse(event.data)
  if (!message.id || !pending.has(message.id)) return
  const { resolve, reject } = pending.get(message.id)
  pending.delete(message.id)
  if (message.error) reject(new Error(message.error.message))
  else resolve(message.result)
})

const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
await send('Page.enable', {}, sessionId)
await send('Emulation.setDeviceMetricsOverride', {
  width: 393,
  height: 852,
  deviceScaleFactor: 1,
  mobile: true,
}, sessionId)

await mkdir(OUT, { recursive: true })
const v1 = await shot(sessionId, `${BASE}/`, 'dark')
await writeFile(new URL('v1-home.png', OUT), v1)

for (const [frame, name] of FRAMES) {
  for (const scheme of ['dark', 'light']) {
    const png = await shot(sessionId, `${BASE}/v2/?frame=${frame}`, scheme)
    await writeFile(new URL(`${name}-${scheme}.png`, OUT), png)
    process.stdout.write(`${name}-${scheme}\n`)
  }
}

browser.close()
chrome.kill()
