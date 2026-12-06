import assert from 'node:assert/strict'
const base = process.argv[2]
assert.ok(base?.startsWith('http://127.0.0.1:') && new URL(base).hostname === '127.0.0.1')
let checks = 0
for (const path of ['/', '/tcg', '/tcg/pokemon', '/tcg/onepiece', '/tcg/how-to-order', '/tcg/faq', '/tcg/quote', '/about', '/services', '/pricing', '/flow', '/contact', '/quote', '/terms', '/privacy']) {
  const response = await fetch(base + path, { redirect: 'manual' })
  assert.equal(response.status, 200, path)
  const html = await response.text()
  assert.match(html, /YUKIMICHI/)
  assert.doesNotMatch(html, /緊急セキュリティメンテナンスのお知らせ/)
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff')
  if (path === '/contact' || path === '/quote') {
    const inputs = [...html.matchAll(/<(?:input|textarea|select)\b[^>]*>/g)].map(m => m[0])
    const required = inputs.filter(input => /\srequired(?:=|\s|>)/.test(input))
    assert.equal(required.length, 1, path)
    assert.match(required[0], /name="email"/)
    assert.match(html, /type="submit"/)
    assert.doesNotMatch(html, /type="submit"[^>]*disabled/)
  }
  checks++
}
for (const path of ['/admin', '/admin/outbound', '/.env', '/unknown-normal-operation-check']) {
  assert.equal((await fetch(base + path, { redirect: 'manual' })).status, 404, path)
  checks++
}
for (const path of ['/robots.txt', '/sitemap.xml']) {
  assert.equal((await fetch(base + path)).status, 200, path)
  checks++
}
assert.equal((await fetch(base + '/api/inquiry')).status, 405)
// Invalid requests only. This script never supplies an email or sends mail.
for (const [body, origin, expected] of [['null', base, 400], ['[]', base, 400], ['{}', base, 400], ['{}', 'https://other.example.invalid', 403]]) {
  const response = await fetch(base + '/api/inquiry', { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body })
  assert.equal(response.status, expected)
  assert.equal((await response.json()).ok, false)
  checks++
}
console.log(JSON.stringify({ checks: checks + 1, mode: 'normal', externalMailSent: false }))
