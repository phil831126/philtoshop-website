/**
 * 【控制畫面】瀏覽器分頁標題、搜尋說明、連結預覽、結構化資料（<head> 裡的標籤）
 * 【負責功能】在瀏覽器裡切換頁面時，把 src/data/seo.ts 算出的內容寫進 <head>。
 *            第一次打開網頁時，這些標籤已經由 scripts/prerender.mjs 預先寫好；這裡只負責之後的切換。
 * 【常見修改】不需要修改。文字請改 info.txt（見 src/data/seo.ts）。
 */
import type { PageHead } from '@/data/seo'

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.content = content
}

export function applyHead(head: PageHead): void {
  document.title = head.title
  setMeta('name', 'description', head.description)
  setMeta('name', 'robots', head.noindex ? 'noindex' : 'index, follow, max-image-preview:large')
  setMeta('property', 'og:title', head.title)
  setMeta('property', 'og:description', head.description)
  setMeta('property', 'og:url', head.url)
  setMeta('property', 'og:image', head.image)
  setMeta('property', 'og:image:alt', head.imageAlt)
  setMeta('name', 'twitter:title', head.title)
  setMeta('name', 'twitter:description', head.description)
  setMeta('name', 'twitter:image', head.image)

  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!canonical) {
    canonical = document.createElement('link')
    canonical.rel = 'canonical'
    document.head.appendChild(canonical)
  }
  canonical.href = head.url

  let ld = document.getElementById('seo-jsonld')
  if (!ld) {
    ld = document.createElement('script')
    ld.id = 'seo-jsonld'
    ld.setAttribute('type', 'application/ld+json')
    document.head.appendChild(ld)
  }
  ld.textContent = head.jsonLd.length ? JSON.stringify({ '@context': 'https://schema.org', '@graph': head.jsonLd }) : ''
}
