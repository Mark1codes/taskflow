// Run against a local Next production server, e.g. node scripts/check-seo.mjs http://localhost:3000
import assert from "node:assert/strict"
import { request } from "node:http"

const base = new URL(process.argv[2] || "http://localhost:3000")
const site = "https://taskflowai.pro"
const preview = new URL("https://taskflowv1.vercel.app/taskflow-social.png")
const titles = new Set()
const descriptions = new Set()
async function get(path) {
  const response = await fetch(new URL(path, base), { redirect: "manual" })
  assert.equal(response.status, 200, path)
  return response.text()
}

const sitemap = await get("/sitemap.xml")
const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => {
  assert.equal(new URL(url).origin, site)
  return new URL(url).pathname
})
assert.equal(new Set(paths).size, 12)
assert.ok((await get("/robots.txt")).includes("Sitemap: " + site + "/sitemap.xml"))
for (const path of paths) {
  const html = await get(path)
  assert.equal(html.match(/<h1[ >]/g)?.length, 1, path + " heading")
  const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1]
  assert.equal(new URL(canonical).href, site + path, path + " canonical")
  for (const tag of ["og", "twitter"]) {
    assert.ok(html.includes(`"${tag}:image" content="${preview.href}"`), path + " " + tag + " preview")
    const summary = html.match(new RegExp(`"${tag}:description" content="([^"]+)"`))?.[1]
    assert.ok(summary && summary.length <= 125, path + " " + tag + " description")
  }
  assert.ok(html.includes('property="og:image:type" content="image/png"'), path + " preview type")
  assert.ok(!html.includes("noindex"), path)
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1]
  const description = html.match(/name="description" content="([^"]+)"/)?.[1]
  assert.ok(title && !titles.has(title), path + " title")
  assert.ok(description && !descriptions.has(description), path + " description")
  titles.add(title)
  descriptions.add(description)
  if (path === "/") {
    assert.match(html, /<h1[^>]*>AI task management\./)
    for (const link of paths.filter(p => p !== "/")) {
      assert.ok(html.includes('href="' + link + '"'), link + " missing from homepage")
    }
  }
}
for (const path of ["/login", "/signup", "/forgot-password", "/reset-password", "/dashboard", "/auth/callback"]) {
  assert.match(await get(path), /name="robots" content="noindex, nofollow"/, path)
  assert.ok(!paths.includes(path))
}
const local = ["localhost", "127.0.0.1"].includes(base.hostname)
const image = await fetch(local ? new URL(preview.pathname, base) : preview)
assert.equal(image.status, 200, "Social preview must be publicly accessible")
assert.equal(image.headers.get("content-type"), "image/png")
const bytes = Buffer.from(await image.arrayBuffer())
assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [1200, 630])
if (local) {
  const legacy = await fetch(new URL("/share", base))
  assert.ok(Buffer.from(await legacy.arrayBuffer()).equals(bytes), "Legacy share image")
}
const missing = await fetch(new URL("/features/unknown-page", base))
assert.equal(missing.status, 404)
if (base.protocol === "http:" && ["localhost", "127.0.0.1"].includes(base.hostname)) {
  const response = await new Promise((resolve, reject) => {
    request(new URL("/guides?ref=test", base), { headers: { host: "www.taskflowai.pro" } }, resolve)
      .on("error", reject).end()
  })
  response.resume()
  assert.equal(response.statusCode, 308)
  assert.equal(response.headers.location, site + "/guides?ref=test")
}
console.log("SEO checks passed for 12 public pages, 6 private routes, robots, sitemap, preview and routing.")
