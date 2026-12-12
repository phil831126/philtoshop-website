/**
 * 【控制畫面】/（首頁）：首屏主照片、品牌標語、EXPLORE WORKS 按鈕、精選區
 * 【負責功能】讀取首頁文字與照片設定。
 * 【資料來源】✎ 請改 public/images/home/info.txt（主照片、標語、按鈕文字、精選標題、【精選 1】【精選 2】…）。
 *            這個檔案只負責讀取，平常不需要打開。
 * 【常見修改】無。
 * 【注意事項】
 *   - 首頁照片依版面「裁切」顯示（附圖設計），用 info.txt 的「對焦」調整；作品頁、大圖、Works 總覽一律完整顯示。
 *   - 精選每 6 個一組，位置依序為 wide-left → offset-right → inset-left → low-right → low-left → end-right（說明見 src/types/portfolio.ts）。
 *   - 「連結」寫分類 id（emotional）或「分類/作品資料夾」（emotional/被遺忘之人），寫錯時開發模式主控台會提示。
 */
import type { CategoryId, FeaturedLayout, FeaturedWork, HomeHero } from '@/types/portfolio'
import { imageFile } from './images'
import { getProject } from './projects'
import { focus, imagePath, pick, textFile, yes } from './text'

const FOLDER = 'home'

/** 舊的通用描述「Photograph by Philtoshop」對搜尋沒有幫助，視為沒填、改用自動產生的描述 */
const GENERIC_ALT = /^photograph by philtoshop$/i
const altText = (fields: Record<string, string>, key: string, auto: string) => {
  const v = pick(fields, key)
  return v && !GENERIC_ALT.test(v) ? v : auto
}
const home = textFile(FOLDER)
const t = home.fields

/** 「emotional/被遺忘之人」→ 分類與作品（作品可寫資料夾名稱或標題，轉成網址錨點） */
function parseLink(value: string): { categoryId: CategoryId; projectId?: string } {
  const [cat, project] = value
    .replace(/^\/?works\//, '')
    .split(/[/#]/)
    .map((s) => s.trim())
  const categoryId = (cat || 'emotional') as CategoryId
  if (!project) return { categoryId }
  return { categoryId, projectId: getProject(project, categoryId)?.id ?? project }
}

export const hero: HomeHero = {
  image: imageFile(imagePath(FOLDER, t['主照片'], 'hero.jpg'), {
    alt: altText(t, '主照片描述', 'PHILTOSHOP — portrait photography by Phil, Taipei 台北人像攝影'),
    objectPosition: focus(t['主照片對焦']),
  }),
  tagline: pick(t, '標語', 'Capturing every\nmoment, the\nunreserved\nversion of you.'),
  ctaLabel: pick(t, '按鈕文字', 'EXPLORE WORKS'),
  ctaTo: '/works',
}

/** 精選區標題：*星號* 包起來的字為斜體；留空＝不顯示 */
const headingText = pick(t, '精選標題')
const italic = /\*([^*]+)\*/.exec(headingText)
export const featuredHeading = {
  regular: (italic ? headingText.slice(0, italic.index) : headingText).trim(),
  italic: italic?.[1]?.trim() ?? '',
}

export const LAYOUTS: FeaturedLayout[] = ['wide-left', 'offset-right', 'inset-left', 'low-right', 'low-left', 'end-right']

export const featured: FeaturedWork[] = home.sections.map((s, i) => {
  const f = s.fields
  const link = parseLink(pick(f, '連結', 'emotional'))
  const project = link.projectId ? getProject(link.projectId, link.categoryId) : undefined
  const autoAlt = [
    pick(f, '標題', link.categoryId),
    project ? `｜${project.title}` : '',
    ` — portrait${project?.model ? ` of ${project.model.split('\n').join(' & ')}` : ''} by PHILTOSHOP, Taipei`,
  ].join('')
  return {
    id: `featured-${i + 1}`,
    label: s.title,
    categoryId: link.categoryId,
    projectId: link.projectId,
    image: imageFile(imagePath(FOLDER, f['照片'], `featured-${i + 1}.jpg`), {
      alt: altText(f, '照片描述', autoAlt),
      objectPosition: focus(f['對焦']),
    }),
    number: pick(f, '編號'),
    heading: pick(f, '標題'),
    text: pick(f, '介紹'),
    layout: LAYOUTS[i % LAYOUTS.length]!,
    order: i + 1,
    published: yes(f['顯示']),
  }
})

/** 要顯示的精選項目（依 info.txt 的先後順序） */
export const publishedFeatured: FeaturedWork[] = featured.filter((f) => f.published)
