/**
 * 【控制畫面】無（正式建置的最後一步，npm run build 自動執行）
 * 【負責功能】SEO／GEO：把每一頁先做成完整的 HTML，讓 Google 與 AI 搜尋（ChatGPT、Claude、Perplexity…）
 *            不用執行 JavaScript 就讀得到內容，並產生：
 *   - dist/index.html、works.html、works/<分類>.html、about.html：每頁有自己的標題、說明、正式網址、預覽圖、結構化資料
 *   - dist/404.html：找不到的網址（回傳真正的 404，不會被搜尋引擎當成重複頁面）
 *   - dist/sitemap.xml：所有網址與作品照片（Google 圖片搜尋）
 *   - dist/robots.txt：允許搜尋引擎與 AI 讀取，並告訴它們 sitemap 在哪裡
 *   - dist/llms.txt：給 AI 讀的網站摘要（攝影師介紹、聯絡方式、每組作品）
 * 【資料來源】src/data/seo.ts（文字全部來自 public/images/ 的 info.txt）。
 * 【常見修改】不需要修改。新增照片、作品、改 info.txt 後重新建置就會自動更新。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'vite'
import vue from '@vitejs/plugin-vue'

const root = fileURLToPath(new URL('..', import.meta.url))
const dist = path.join(root, 'dist')
const ssrOut = path.join(root, 'dist-ssr')

/** 1. 把網站程式打包成可以在 Node 執行的版本（只用來產生 HTML，不會放上網站） */
await build({
  configFile: false,
  root,
  logLevel: 'warn',
  plugins: [vue()],
  resolve: { alias: { '@': path.join(root, 'src') } },
  build: {
    ssr: 'src/entry-server.ts',
    outDir: ssrOut,
    emptyOutDir: true,
    rollupOptions: { output: { entryFileNames: 'entry-server.mjs' } },
  },
})

const server = await import(pathToFileURL(path.join(ssrOut, 'entry-server.mjs')).href)
const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')
if (!template.includes('<!--seo-->') || !template.includes('<div id="app"></div>')) {
  throw new Error('index.html 缺少 <!--seo--> 標記或 <div id="app"></div>，無法預先產生頁面')
}

/** 各頁的樣式檔（分類頁、About…）原本要等程式載入才會下載；先寫進每一頁，打開時畫面就是排好的 */
const cssLinks = fs
  .readdirSync(path.join(dist, 'static'))
  .filter((f) => f.endsWith('.css') && !template.includes(`/static/${f}`))
  .map((f) => `<link rel="stylesheet" crossorigin href="/static/${f}">`)
  .join('\n    ')

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
/** JSON-LD 放在 <script> 裡：避免內容出現 </script> 而提早結束 */
const jsonForScript = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c')

function headTags(head) {
  const tags = [
    `<title>${esc(head.title)}</title>`,
    `<meta name="description" content="${esc(head.description)}" />`,
    `<meta name="robots" content="${head.noindex ? 'noindex' : 'index, follow, max-image-preview:large'}" />`,
    head.noindex ? '' : `<link rel="canonical" href="${esc(head.url)}" />`,
    `<meta property="og:title" content="${esc(head.title)}" />`,
    `<meta property="og:description" content="${esc(head.description)}" />`,
    `<meta property="og:url" content="${esc(head.url)}" />`,
    `<meta property="og:image" content="${esc(head.image)}" />`,
    `<meta property="og:image:width" content="${head.imageWidth}" />`,
    `<meta property="og:image:height" content="${head.imageHeight}" />`,
    `<meta property="og:image:alt" content="${esc(head.imageAlt)}" />`,
    `<meta name="twitter:title" content="${esc(head.title)}" />`,
    `<meta name="twitter:description" content="${esc(head.description)}" />`,
    `<meta name="twitter:image" content="${esc(head.image)}" />`,
    head.jsonLd.length
      ? `<script type="application/ld+json" id="seo-jsonld">${jsonForScript({ '@context': 'https://schema.org', '@graph': head.jsonLd })}</script>`
      : '',
  ]
  return tags.filter(Boolean).join('\n    ')
}

/** 網址 → dist 裡的檔案（vercel.json 的 cleanUrls 讓 /about 對應 about.html） */
const fileFor = (url) => (url === '/' ? 'index.html' : `${url.slice(1)}.html`)

async function writePage(url, outFile) {
  const html = await server.render(url)
  const head = server.pageHead(url)
  const page = template
    .replace(/<!--seo-->[\s\S]*?<!--\/seo-->/, headTags(head))
    .replace('</head>', `  ${cssLinks}\n  </head>`)
    .replace('<div id="app"></div>', `<div id="app">${html}</div>`)
  const file = path.join(dist, outFile)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, page)
}

const paths = server.indexablePaths()
for (const url of paths) await writePage(url, fileFor(url))
await writePage('/404', '404.html')

/** sitemap.xml（含作品照片，讓 Google 圖片搜尋找到） */
const xmlEsc = (s) => esc(s).replace(/'/g, '&apos;')
const today = new Date().toISOString().slice(0, 10)
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
  ...paths.map((url) => {
    const images = server
      .pagePhotos(url)
      .map((p) => `    <image:image><image:loc>${xmlEsc(server.SITE_URL + p.src.split('?')[0])}</image:loc></image:image>`)
    return [
      '  <url>',
      `    <loc>${xmlEsc(server.SITE_URL + (url === '/' ? '/' : url))}</loc>`,
      `    <lastmod>${today}</lastmod>`,
      ...images,
      '  </url>',
    ].join('\n')
  }),
  '</urlset>',
  '',
].join('\n')
fs.writeFileSync(path.join(dist, 'sitemap.xml'), sitemap)

/** robots.txt：全部開放（含 AI 搜尋的爬蟲），並指出 sitemap 位置 */
fs.writeFileSync(
  path.join(dist, 'robots.txt'),
  ['User-agent: *', 'Allow: /', '', `Sitemap: ${server.SITE_URL}/sitemap.xml`, ''].join('\n'),
)

/** llms.txt：給 AI 讀的網站摘要 */
fs.writeFileSync(path.join(dist, 'llms.txt'), server.llmsText())

fs.rmSync(ssrOut, { recursive: true, force: true })
console.log(`\n  🔎 SEO：已預先產生 ${paths.length} 頁＋404，以及 sitemap.xml、robots.txt、llms.txt\n`)
