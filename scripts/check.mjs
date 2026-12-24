// Walks through the built site in a real browser. Usage: npm run build, npm run preview, then npm test -- [desktop|tablet|phone]
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const sizes = { desktop: [1440, 900], tablet: [820, 1100], phone: [390, 844] }
const name = process.argv[2] ?? 'desktop', out = process.env.OUT, wait = Number(process.env.WAIT ?? 2500)
const [width, height] = sizes[name]
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width, height }, hasTouch: name !== 'desktop', reducedMotion: process.env.MOTION ? 'no-preference' : 'reduce' })
const problems = []
page.on('pageerror', (e) => problems.push(String(e)))
page.on('console', (m) => m.type() === 'error' && problems.push(m.text()))
const loaded = []
page.on('response', (r) => { if (r.url().startsWith('http') && /\.js(\?|$)/.test(r.url())) loaded.push(r.url()) })
page.setDefaultTimeout(30000)
const shot = async (n, o = {}) => out && page.screenshot({ path: `${out}/${name}-${n}.jpg`, type: 'jpeg', quality: 80, ...o })
const pick = (group, value) => page.locator(`input[name="${group}"][value="${value}"]`).check({ force: true })
const text = async (sel) => (await page.locator(sel).innerText()).replace(/\s+/g, ' ')
const to = async (sel) => { await page.locator(sel).evaluate((e) => e.scrollIntoView()); await page.waitForTimeout(300) }
const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)

const base = process.env.URL ?? 'http://localhost:4173/'
await page.goto(base)
await page.waitForSelector('h1'); await page.evaluate(() => document.fonts.ready)
// The hosted site posts its forms to contact.php, or to itself on Netlify. Answer for them here, and look at what was posted. Opened as a single file, it offers an email instead.
const hosted = base.startsWith('http'), posts = []
let refuse = false
const outlines = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('body > form[name]')].map((f) => [f.getAttribute('name'), [...f.querySelectorAll('[name]')].map((i) => i.getAttribute('name'))])))
const netlify = Object.keys(outlines).length > 0
await page.route('**/*', (r) => {
  if (r.request().method() !== 'POST') return r.fallback()
  assert.equal(new URL(r.request().url()).pathname, netlify ? '/' : '/contact.php')
  if (refuse) return r.fulfill({ status: 500, body: '{"ok":false}' })
  posts.push(r.request().postDataBuffer().toString('latin1'))
  return r.fulfill({ status: 200, body: netlify ? 'Thank you' : '{"ok":true}' })
})
const next = hosted ? 'request is complete' : 'One last step'
const posted = (form) => {
  if (!hosted) return
  const p = posts.pop() ?? ''; assert.ok(p.includes(`name="form-name"\r\n\r\n${form}\r\n`) && p.includes('name="email"\r\n\r\nname@example.com\r\n'), `${form} was not posted`)
  // Netlify drops any field its outline does not list.
  if (netlify) for (const [, k] of p.matchAll(/; name="([^"]+)"/g)) assert.ok(k === 'form-name' || outlines[form].includes(k), `Netlify does not know the field ${k}`)
}
const mail = async (want) => { if (!hosted) { const h = decodeURIComponent(await page.getByRole('link', { name: 'Send by email' }).getAttribute('href')); assert.ok(h.startsWith('mailto:info@thenouee.com?') && h.includes(want), h) } }
await page.waitForSelector('#loading', { state: 'detached' })
assert.ok((await wide()) <= 0, 'page scrolls sideways')
await shot('hero')
// A quote can be asked for without designing a rug.
await page.locator('#top').getByRole('button', { name: 'Request a Quote' }).click(); await page.waitForTimeout(600); await shot('quote-open')
assert.doesNotMatch(await text('dialog[open]'), /Estimated retail guide/)
for (const [k, v] of Object.entries({ studio: 'Example Studio', email: 'name@example.com', location: 'Paris', notes: 'A round rug.' })) await page.fill(`#brief-${k}`, v)
await page.getByRole('button', { name: 'Request formal quote', exact: true }).click(); await page.getByRole('heading', { name: next }).waitFor(); posted('formal-quote'); await mail('Notes: A round rug.')
assert.match(await text('dialog[open]'), /to agree the design and size/); assert.doesNotMatch(await text('dialog[open]'), /Customs code/); await page.keyboard.press('Escape')
await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300)
if (name === 'phone') { await page.getByRole('button', { name: 'Menu' }).click(); await shot('menu'); await page.getByRole('button', { name: 'Close', exact: true }).click() }

// Every nav link leads somewhere.
for (const href of await page.locator('header a[href^="#"], main a[href^="#"]').evaluateAll((a) => a.map((x) => x.getAttribute('href')))) assert.equal(await page.locator(href).count(), 1, `${href} is missing`)

// Each piece opens with its details, and one is loaded into the studio.
await to('#collections'); await shot('collections')
const cards = page.locator('#collections li button')
assert.equal(await cards.count(), 6)
for (let i = 0; i < 6; i++) {
  await cards.nth(i).click()
  const t = await text('dialog[open]')
  for (const want of ['knots per square inch', 'Wool and silk', 'Dimensions', ' cm', 'Estimated retail guide']) assert.ok(t.includes(want), `piece ${i + 1} lacks ${want}`)
  if (i === 0) await shot('piece')
  if (i < 5) { await page.keyboard.press('Escape'); await page.waitForSelector('dialog[open]', { state: 'detached' }) }
}
await page.keyboard.press('Escape'); await cards.nth(1).click()
await page.locator('dialog[open]').getByRole('button', { name: 'Open in the Bespoke Studio' }).click()
await page.waitForSelector('#studio canvas.opacity-100[role=img]')
assert.match(await text('#studio'), /Rooster & Tiger/); assert.match(await text('#studio'), /70% wool, 30% silk/)
await to('#studio .sticky'); await page.waitForTimeout(wait); await shot('room')
await pick('view', 'macro'); await page.waitForTimeout(wait + 400); await shot('weave')
await pick('view', 'plan'); await page.waitForTimeout(wait); await shot('plan')
await pick('design', 'tiger'); await pick('colourway', 'charcoal'); await page.waitForTimeout(wait); await shot('plan-tiger')
await pick('colourway', 'natural'); await pick('view', 'room')
await page.fill('#studio-width', '200'); await page.fill('#studio-length', '300')
assert.match(await text('#studio'), /6\.00 sqm, 64\.6 sqft/)
// The 8 x 10 ft benchmark table, in dollars: knots, silk share, retail guide to the nearest 50. It is the only price shown.
const amounts = async (sel) => [...new Set((await text(sel)).match(/[£€$][\d,]+/g))]
/** The figure glides to its new value, so give a slow machine time to settle. */
const settles = async (want, what) => { for (let i = 0; i < 80 && (await amounts('#studio')).length > 1; i++) await page.waitForTimeout(250); assert.deepEqual(await amounts('#studio'), [want], what) }
await pick('currency-bar', 'USD'); await pick('size', '8x10')
for (const [knots, silk, guide] of [[60, 0, '$4,700'], [60, 20, '$5,250'], [100, 0, '$5,750'], [100, 80, '$8,950'], [100, 100, '$9,750'], [100, 20, '$6,550']]) {
  await pick('knots', knots); await page.locator('#silk').fill(String(silk)); await page.waitForTimeout(150)
  await settles(guide, `${knots}-knot, ${silk}% silk`)
  assert.ok((await text('#studio')).includes(silk > 50 ? 'HS 5701.90' : 'HS 5701.10'), 'customs code')
}
for (const want of ['Estimated Retail Guide (Custom-Made to Order)', 'Verified interior designers & architects receive preferred trade terms with their formal project quotation.', '6 to 10 weeks']) assert.ok((await text('#studio')).includes(want), `missing ${want}`)
await page.locator('#studio').getByRole('button', { name: 'Request Formal Quote & Trade Rate' }).scrollIntoViewIfNeeded(); await page.waitForTimeout(wait); await shot('price')
await pick('currency-bar', 'EUR'); await page.waitForTimeout(300); await settles('€6,100')
await pick('currency-bar', 'GBP'); await page.waitForTimeout(300); await settles('£5,100')
await page.fill('#studio-width', '200'); await page.fill('#studio-length', '300')
await page.fill('#studio-width', '20'); assert.match(await text('#studio'), /Enter 60 to 1000 cm/); await page.locator('#studio-width').blur()

await page.locator('#studio').getByRole('button', { name: 'Request Formal Quote & Trade Rate' }).click()
assert.equal(await page.inputValue('#brief-width'), '200')
assert.match(await text('dialog[open]'), /Tiger Relief, as drawn/)
await page.fill('#brief-email', ''); await page.getByRole('button', { name: 'Request formal quote', exact: true }).click()
assert.match(await text('dialog[open]'), /Enter your email/)
await page.fill('#brief-studio', 'Example Studio'); await page.fill('#brief-email', 'name@example.com'); await page.fill('#brief-location', 'London, UK')
await page.setInputFiles('#brief-files', { name: 'moodboard.png', mimeType: 'image/png', buffer: Buffer.from('x') })
await page.locator('dialog[open]').evaluate((e) => { e.scrollTop = 0 }); await shot('request')
if (hosted) {
  // A refused send keeps the form and offers the same request as an email.
  refuse = true; await page.getByRole('button', { name: 'Request formal quote', exact: true }).click(); await page.getByRole('link', { name: 'Send by email' }).waitFor()
  const h = decodeURIComponent(await page.getByRole('link', { name: 'Send by email' }).getAttribute('href')); assert.ok(h.startsWith('mailto:info@thenouee.com?') && h.includes('Project location: London, UK') && h.includes('moodboard.png'), h)
  assert.match(await text('dialog[open]'), /This didn’t send.*attach your files/s); assert.doesNotMatch(await text('dialog[open]'), /is complete/)
  await page.getByRole('button', { name: 'Copy the message' }).click(); await page.getByText(/Copied\.|blocked the copy/).waitFor()
  await page.getByRole('link', { name: 'Send by email' }).scrollIntoViewIfNeeded(); await shot('failed'); refuse = false
  assert.ok(problems.length === 2 && problems.every((x) => /\b500\b/.test(x)), problems.join()); problems.length = 0
}
await page.getByRole('button', { name: 'Request formal quote', exact: true }).click()
await page.getByRole('heading', { name: next }).waitFor(); posted('formal-quote'); await mail('Project location: London, UK')
const done = await text('dialog[open]')
for (const want of ['48 hours', 'CAD render', 'London, UK', '200 × 300 cm', '100-Knot, 80% wool, 20% silk', 'Estimated retail guide', 'Designer or architect', 'trade rate', 'moodboard.png']) assert.ok(done.includes(want), `confirmation lacks ${want}`)
await shot('done'); await page.keyboard.press('Escape')

await page.locator('footer').getByRole('button', { name: 'Contact us' }).click(); await page.waitForTimeout(600); await shot('message')
await page.getByRole('button', { name: 'Send message' }).click(); assert.match(await text('dialog[open]'), /Enter your message/)
for (const [k, v] of Object.entries({ name: 'Example Name', email: 'name@example.com', message: 'A runner for a long hallway.' })) await page.fill(`#contact-${k}`, v)
await page.getByRole('button', { name: 'Send message' }).click()
await page.getByRole('heading', { name: hosted ? 'Your message is on its way' : next }).waitFor(); posted('contact'); await mail('Message: A runner for a long hallway.')
assert.match(await text('dialog[open]'), /be in touch personally at name@example.com/); await shot('messaged')
await page.keyboard.press('Escape'); assert.equal(await page.locator('dialog[open]').count(), 0)

await page.getByRole('button', { name: 'Join' }).click(); assert.match(await text('footer'), /Enter an email/)
await page.fill('#list-email', 'name@example.com'); await page.getByRole('button', { name: 'Join' }).click(); await page.waitForTimeout(300); assert.match(await text('footer'), hosted ? /is on the list/ : /One last step/); posted('trade-list')

for (const id of ['materials', 'process', 'quote', 'trade']) { await to(`#${id}`); await shot(id) }
for (const [name, url] of [['Instagram', 'https://www.instagram.com/the_nouee/'], ['Facebook', 'https://www.facebook.com/share/19rP9R8Hnm/'], ['Pinterest', 'https://pin.it/4MsDoANeE']]) assert.equal(await page.locator('footer').getByRole('link', { name }).getAttribute('href'), url)
await to('footer'); await shot('footer')
if (out) { await page.evaluate(() => document.querySelectorAll('img').forEach((i) => { i.loading = 'eager' })); await page.waitForTimeout(800); await shot('full', { fullPage: true, quality: 70 }) }
assert.ok((await wide()) <= 0, 'page scrolls sideways')
// Costs, margins and trade prices must never reach the public page or its code.
const scripts = await page.locator('script[src]').evaluateAll((s) => s.map((x) => x.src))
const code = await Promise.all([...new Set([...scripts, ...loaded])].map((u) => fetch(u).then((r) => r.text())))
const html = [await page.content(), ...code].join('\n')
for (const word of [/tradeMultiplier/, /tradeDiscount/, /\blanded\b/i, /\bfactory (cost|rate|price)/i, /\bFOB\b/, /wholesale/i, /\d+% (off|less than|below) retail/, /INTERNAL_BREAKDOWN/, /ATELIER/, /Woven to Order/i, /REDACTED/, /swatch kit/i, /in preparation/i, /out of stock/i]) assert.ok(!word.test(html), `page contains ${word}`)
assert.ok(!/\bREX\b|preferential origin|to be added/i.test(await text('body')), 'unconfirmed details stay off the page')
await page.reload(); await page.waitForSelector('h1')
assert.equal(await page.inputValue('#studio-length'), '300', 'spec is remembered')
assert.deepEqual(problems, [])
console.log(name, 'passed')
await browser.close()
