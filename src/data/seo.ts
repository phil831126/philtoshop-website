/**
 * 【控制畫面】每一頁的 <head>：瀏覽器分頁標題、搜尋結果的說明文字、連結預覽（Open Graph）、
 *            給 Google 與 AI 搜尋讀的結構化資料（JSON-LD）。
 * 【負責功能】依網址算出這一頁的標題、說明、正式網址與結構化資料。
 *            正式建置時 scripts/prerender.mjs 會用它把每一頁先做成完整的 HTML（搜尋引擎、AI 不用執行程式就讀得到內容）；
 *            在瀏覽器裡切換頁面時，src/router 也用它更新分頁標題與說明。
 * 【資料來源】全部來自 info.txt（經 src/data 的各檔讀取）。
 *            ✎ 首頁標題與網站介紹：public/images/info.txt 的「首頁標題」「網站介紹」（留空＝使用下方預設）。
 *            分類頁的說明會自動用分類「介紹」加上各組作品名稱與模特，不需要另外寫。
 * 【常見修改】網域改變時改 SITE_URL（也要改 index.html 的 og:image）。
 * 【注意事項】這裡只描述網站上已經公開的資訊（名稱、IG、Email、作品）；請勿加入不公開的個人資料。
 */
import { about } from './about'
import { categories, getCategory, sortedCategories, worksPage } from './categories'
import { getCoverPhoto, getPublishedProjects } from './projects'
import { contact, site } from './site'
import { pick, textFile } from './text'
import type { Photo, Project } from '@/types/portfolio'

/** 正式網址（不含最後的 /） */
export const SITE_URL = 'https://www.philtoshop.com'

const t = textFile('').fields

/** 攝影師的稱呼與所在地（About 自我介紹裡寫的「台北攝影Phil」） */
const PERSON_NAME = 'Phil'
const LOCALITY = 'Taipei'

export const seoText = {
  homeTitle: pick(t, '首頁標題', `${site.brandName}｜台北人像攝影師 Phil 的攝影作品集`),
  siteDescription: pick(
    t,
    '網站介紹',
    `台北人像攝影師 Phil（${site.brandName}）的攝影作品集：${sortedCategories.map((c) => c.name).join('、')}。` +
      'Capturing every moment, the unreserved version of you. 歡迎透過 IG、Email 或委託表單預約人像拍攝。',
  ),
}

export interface PageHead {
  title: string
  description: string
  /** 正式網址（完整網址） */
  url: string
  /** 連結預覽圖（完整網址）與描述 */
  image: string
  imageAlt: string
  imageWidth: number
  imageHeight: number
  /** true＝不讓搜尋引擎收錄（404 頁） */
  noindex: boolean
  jsonLd: Record<string, unknown>[]
}

const abs = (path: string) => (/^https?:\/\//.test(path) ? path : `${SITE_URL}${path.startsWith('/') ? '' : '/'}${path}`)
/** 照片網址（去掉 ?v= 版本參數，改成完整網址） */
const photoAbs = (photo: Photo) => abs(photo.src.split('?')[0]!)

/** 一行文字：換行換成空白、去掉 [文字](網址) 的網址部分 */
const oneLine = (s: string) =>
  s
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\s*\n\s*/g, ' ')
    .trim()

/** 限制說明長度（搜尋結果大約只顯示這麼多字） */
function clip(s: string, max = 150): string {
  const text = oneLine(s)
  if (text.length <= max) return text
  // 盡量在「、」「。」「，」或空白處截斷，不要切在一半
  const cut = text.slice(0, max - 1)
  const at = Math.max(cut.lastIndexOf('、'), cut.lastIndexOf('。'), cut.lastIndexOf('，'), cut.lastIndexOf(' '))
  return `${(at > max * 0.6 ? cut.slice(0, at) : cut).trimEnd()}…`
}

/** 模特（info.txt 可寫好幾行）→「A、B」 */
const modelNames = (s: string) =>
  s
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean)
    .join('、')

const titleOf =(page: string) => `${page} — ${site.titleSuffix}｜台北人像攝影師 Phil`

/** 日期「2026/02」→「2026-02」（結構化資料用的格式）；看不懂就不寫 */
function isoDate(s: string): string | undefined {
  const m = /^(\d{4})(?:[/.\-年](\d{1,2}))?(?:[/.\-月](\d{1,2}))?/.exec(s.trim())
  if (!m) return undefined
  return [m[1], m[2]?.padStart(2, '0'), m[3]?.padStart(2, '0')].filter(Boolean).join('-')
}

const ids = {
  person: `${SITE_URL}/#person`,
  website: `${SITE_URL}/#website`,
}

const ogDefault = {
  image: `${SITE_URL}/og-image.jpg`,
  imageAlt: `${site.brandName} — Photography by Phil`,
  imageWidth: 1200,
  imageHeight: 630,
}

function person(): Record<string, unknown> {
  return {
    '@type': 'Person',
    '@id': ids.person,
    name: PERSON_NAME,
    alternateName: [site.brandName, 'Philtoshop', 'Philtoshop Photography'],
    jobTitle: '人像攝影師 Portrait Photographer',
    description: clip(about.bio.join(' '), 300),
    url: `${SITE_URL}/about`,
    image: photoAbs(about.image),
    ...(contact.email ? { email: `mailto:${contact.email}` } : {}),
    sameAs: [contact.instagramUrl].filter(Boolean),
    address: { '@type': 'PostalAddress', addressLocality: LOCALITY, addressCountry: 'TW' },
    homeLocation: { '@type': 'City', name: '台北 Taipei' },
    knowsAbout: ['人像攝影', 'Portrait photography', ...sortedCategories.map((c) => `${c.name} photography`)],
  }
}

function website(): Record<string, unknown> {
  return {
    '@type': 'WebSite',
    '@id': ids.website,
    url: `${SITE_URL}/`,
    name: site.brandName,
    alternateName: ['Philtoshop Photography', `${site.brandName} ${site.brandSubtitle}`],
    description: seoText.siteDescription,
    inLanguage: 'zh-Hant-TW',
    publisher: { '@id': ids.person },
  }
}

function breadcrumb(items: { name: string; url: string }[]): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, name: item.name, item: item.url })),
  }
}

function imageObject(photo: Photo): Record<string, unknown> {
  return {
    '@type': 'ImageObject',
    contentUrl: photoAbs(photo),
    width: photo.width,
    height: photo.height,
    description: photo.caption ? `${photo.alt}｜${photo.caption}` : photo.alt,
    creator: { '@id': ids.person },
    creditText: site.brandName,
    copyrightNotice: `© ${site.copyrightName}`,
  }
}

/** 一組作品的介紹句，例如「被遺忘之人（模特 Hsin，2026/01）」 */
function projectLabel(p: Project): string {
  const extra = [p.model ? `模特 ${modelNames(p.model)}` : '', p.date].filter(Boolean).join('，')
  return extra ? `${p.title}（${extra}）` : p.title
}

function projectGallery(p: Project, pageUrl: string): Record<string, unknown> {
  const models = p.model
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
  const date = isoDate(p.date)
  return {
    '@type': 'ImageGallery',
    '@id': `${pageUrl}#${encodeURIComponent(p.id)}`,
    url: `${pageUrl}#${encodeURIComponent(p.id)}`,
    name: p.title,
    ...(p.description ? { description: oneLine(p.description) } : {}),
    ...(date ? { dateCreated: date } : {}),
    creator: { '@id': ids.person },
    ...(models.length
      ? {
          about: models.map((name, i) => ({
            '@type': 'Person',
            name,
            ...(p.instagram[i] ? { sameAs: p.instagram[i]!.url } : {}),
          })),
        }
      : {}),
    numberOfItems: p.photos.length,
    image: p.photos.map(imageObject),
  }
}

/** 依網址取得這一頁的 head 資料；找不到的網址回傳 404 頁 */
export function pageHead(path: string): PageHead {
  const clean = (path.split(/[?#]/)[0] || '/').replace(/\/+$/, '') || '/'
  const home = { name: 'Home', url: `${SITE_URL}/` }

  if (clean === '/') {
    return {
      ...ogDefault,
      title: seoText.homeTitle,
      description: clip(seoText.siteDescription, 160),
      url: `${SITE_URL}/`,
      noindex: false,
      jsonLd: [website(), person()],
    }
  }

  if (clean === '/works') {
    const url = `${SITE_URL}/works`
    const description = clip(
      `${oneLine(worksPage.intro)} ${sortedCategories
        .map((c) => `${c.name}：${oneLine(c.summary || c.intro)}`)
        .join(' ')}`,
    )
    return {
      ...ogDefault,
      title: titleOf(worksPage.title),
      description,
      url,
      noindex: false,
      jsonLd: [
        {
          '@type': 'CollectionPage',
          '@id': url,
          url,
          name: `${worksPage.title} — ${site.brandName}`,
          description,
          isPartOf: { '@id': ids.website },
          author: { '@id': ids.person },
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: sortedCategories.map((c, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              url: `${SITE_URL}/works/${c.id}`,
              name: c.name,
            })),
          },
        },
        breadcrumb([home, { name: worksPage.title, url }]),
      ],
    }
  }

  const cat = /^\/works\/([^/]+)$/.exec(clean)
  const category = cat ? getCategory(cat[1]!) : undefined
  if (category) {
    const url = `${SITE_URL}/works/${category.id}`
    const projects = getPublishedProjects(category.id)
    const description = clip(
      `${category.name}｜${oneLine(category.intro || category.summary)} 台北人像攝影師 Phil（${site.brandName}）的 ${category.name} 系列作品` +
        (projects.length ? `：${projects.map(projectLabel).join('、')}。` : '。'),
      200,
    )
    const cover = projects[0] ? getCoverPhoto(projects[0]) : undefined
    return {
      ...ogDefault,
      ...(cover
        ? { image: photoAbs(cover), imageAlt: cover.alt, imageWidth: cover.width, imageHeight: cover.height }
        : {}),
      title: titleOf(`${category.name} 系列作品`),
      description,
      url,
      noindex: false,
      jsonLd: [
        {
          '@type': 'CollectionPage',
          '@id': url,
          url,
          name: `${category.name} — ${site.brandName}`,
          description,
          inLanguage: 'zh-Hant-TW',
          isPartOf: { '@id': ids.website },
          author: { '@id': ids.person },
          hasPart: projects.map((p) => projectGallery(p, url)),
        },
        breadcrumb([home, { name: worksPage.title, url: `${SITE_URL}/works` }, { name: category.name, url }]),
      ],
    }
  }

  if (clean === '/about') {
    const url = `${SITE_URL}/about`
    const description = clip(about.bio.join(' '), 160)
    return {
      ...ogDefault,
      image: photoAbs(about.image),
      imageAlt: about.image.alt,
      imageWidth: about.image.width,
      imageHeight: about.image.height,
      title: titleOf('About'),
      description,
      url,
      noindex: false,
      jsonLd: [
        {
          '@type': 'ProfilePage',
          '@id': url,
          url,
          name: `About — ${site.brandName}`,
          description,
          inLanguage: 'zh-Hant-TW',
          isPartOf: { '@id': ids.website },
          mainEntity: person(),
        },
        breadcrumb([home, { name: 'About', url }]),
      ],
    }
  }

  return {
    ...ogDefault,
    title: titleOf('Page not found'),
    description: clip(seoText.siteDescription, 160),
    url: `${SITE_URL}${clean}`,
    noindex: true,
    jsonLd: [],
  }
}

/** 所有要收錄的網址（sitemap.xml、預先產生 HTML 用） */
export function indexablePaths(): string[] {
  return ['/', '/works', ...sortedCategories.map((c) => `/works/${c.id}`), '/about']
}

/** sitemap.xml 裡每個網址附上的照片（讓 Google 圖片搜尋找到作品） */
export function pagePhotos(path: string): Photo[] {
  const cat = /^\/works\/([^/]+)$/.exec(path)
  if (cat) return getPublishedProjects(cat[1] as never).flatMap((p) => p.photos)
  if (path === '/about') return [about.image]
  if (path === '/works') {
    return categories
      .map((c) => c.coverImage ?? (getPublishedProjects(c.id)[0] && getCoverPhoto(getPublishedProjects(c.id)[0]!)))
      .filter((p): p is Photo => !!p)
  }
  return []
}

/**
 * llms.txt：給 ChatGPT、Claude、Perplexity 等 AI 讀的網站摘要（Markdown）。
 * 內容全部來自 info.txt，作品新增後重新建置就會更新。
 */
export function llmsText(): string {
  const lines: string[] = []
  lines.push(`# ${site.brandName}`, '')
  lines.push(`> ${oneLine(seoText.siteDescription)}`, '')
  lines.push(
    `${site.brandName} 是台北人像攝影師 Phil 的個人攝影作品集網站（${SITE_URL}/）。` +
      '作品以人像為主，分成數個系列，每組作品標示模特、拍攝年月與照片。',
    '',
  )
  lines.push('## About', '')
  lines.push(`- 攝影師：Phil（${site.brandName}），所在地：台北 Taipei, Taiwan`)
  if (about.subheading) lines.push(`- 標語：${oneLine(about.subheading)}`)
  for (const p of about.bio) lines.push(`- ${oneLine(p)}`)
  lines.push(`- 介紹頁：${SITE_URL}/about`, '')
  lines.push('## Contact & booking', '')
  if (contact.instagramUrl) lines.push(`- Instagram：${contact.instagramLabel || contact.instagramUrl}（${contact.instagramUrl}）`)
  if (contact.email) lines.push(`- Email：${contact.email}`)
  if (contact.formUrl) lines.push(`- 拍攝委託表單：${contact.formUrl}`)
  lines.push('')
  lines.push('## Works', '')
  for (const c of sortedCategories) {
    const projects = getPublishedProjects(c.id)
    lines.push(`### [${c.name}](${SITE_URL}/works/${c.id})`, '')
    if (c.intro || c.summary) lines.push(oneLine(c.intro || c.summary), '')
    for (const p of projects) {
      const parts = [p.model ? `模特：${modelNames(p.model)}` : '', p.date ? `日期：${p.date}` : '', `${p.photos.length} 張照片`]
      const desc = p.description ? ` — ${oneLine(p.description)}` : ''
      lines.push(`- [${p.title}](${SITE_URL}/works/${c.id}#${encodeURIComponent(p.id)})：${parts.filter(Boolean).join('，')}${desc}`)
    }
    lines.push('')
  }
  lines.push('## Usage', '')
  lines.push(`- 所有照片版權屬於 ${site.copyrightName}，引用或轉載請註明出處並附上網址。`)
  lines.push(`- 網站地圖：${SITE_URL}/sitemap.xml`, '')
  return lines.join('\n')
}
