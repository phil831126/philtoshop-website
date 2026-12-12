/**
 * 【控制畫面】無（彙整所有作品系列）
 * 【負責功能】依資料夾「自動」建立每組作品：
 *   - public/images/works/<分類>/<作品資料夾>/ 裡有照片＝一組作品（一個章節）
 *   - 照片依檔名排序，寬高自動讀取，照片數自動計算
 *   - 標題：預設＝資料夾名稱（可以用中文、空白、大寫）；info.txt 的「標題」有填才會改用它
 *   - 模特、IG、日期、介紹、順序、封面、照片說明 → 讀取同資料夾的 info.txt
 *   也提供查詢工具給頁面使用：依分類取得作品、找照片、取得封面。
 * 【資料來源】src/data/generated/images.ts（照片）、src/data/generated/content.ts（info.txt 文字），兩者皆自動產生。
 * 【常見修改】不需要修改。新增作品＝新增資料夾放照片；改文字＝改該資料夾的 info.txt。
 * 【注意事項】
 *   - 網址錨點由資料夾名稱產生（空白換成 -），例如「Dark Game」→ /works/style#Dark-Game。
 *   - 首頁精選「連結」、分類「總覽封面」可以寫資料夾名稱或標題，不分大小寫，空白與連字號視為相同。
 */
import type { CategoryId, Photo, PhotoNote, PhotoRef, Project } from '@/types/portfolio'
import { imageFolders, imageSizes } from '../generated/images'
import { photoUrl } from '../images'
import { getCategory, isCategoryId } from '../categories'
import { instagramLinks, num, pick, textFile, yes } from '../text'

const fileName = (src: string) => src.slice(src.lastIndexOf('/') + 1)
const stem = (name: string) => name.replace(/\.[^.]+$/, '')

/**
 * 資料夾名稱 → 預設標題
 *   被遺忘之人 → 被遺忘之人、Dark Game → Dark Game（照原樣）
 *   morning-window → Morning Window（全小寫英文加連字號的舊式寫法，自動轉成標題）
 */
const titleFromFolder = (name: string) =>
  /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/.test(name)
    ? name
        .split(/[-_]+/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ')
    : name.trim()

/** 資料夾名稱 → 網址錨點（空白與網址特殊符號換成 -），例如 Dark Game → Dark-Game */
const anchorFrom = (name: string) => name.trim().replace(/[\s#?%&/\\]+/g, '-')

/** 比對用：不分大小寫，空白、底線、連字號視為相同 */
const sameName = (a: string, b: string) => {
  const norm = (s: string) => s.normalize('NFC').trim().replace(/[\s_-]+/g, '-').toLowerCase()
  return norm(a) === norm(b)
}

/** info.txt 的「照片說明 03」「照片描述 03」→ { '03': { caption, alt } } */
function photoNotesFrom(fields: Record<string, string>): Record<string, PhotoNote> {
  const notes: Record<string, PhotoNote> = {}
  for (const [key, value] of Object.entries(fields)) {
    const m = /^(照片說明|照片描述) (.+)$/.exec(key)
    if (!m || !value.trim()) continue
    const id = stem(m[2]!)
    const note = (notes[id] ??= {})
    if (m[1] === '照片說明') note.caption = value.trim()
    else note.alt = value.trim()
  }
  return notes
}

/** 自動照片描述：作品名稱＋分類＋模特＋攝影師與地點 */
function autoAlt(title: string, categoryId: string, model: string, n: number, total: number): string {
  const category = getCategory(categoryId)?.name ?? ''
  const models = model
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
    .join(' & ')
  return `${title} — ${category ? `${category} ` : ''}portrait${models ? ` of ${models}` : ''} by PHILTOSHOP, Taipei (photo ${n} of ${total})`
}

function buildProject(folder: string, index: number): Project | undefined {
  const [, categoryId, folderName] = folder.split('/')
  if (!categoryId || !folderName || !isCategoryId(categoryId)) return undefined
  const t = textFile(folder).fields
  // 「標題」可以寫成好幾行＝網站上照那樣換行；其他地方（圖片描述、比對名稱）用接成一行的版本
  const titleLines = pick(t, '標題', titleFromFolder(folderName))
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
  const title = titleLines.reduce((acc, line) => (!acc ? line : /[　-鿿＀-￯]$/.test(acc) ? acc + line : `${acc} ${line}`), '')
  const photoNotes = photoNotesFrom(t)
  const files = imageFolders[folder] ?? []
  const used = new Set<string>()
  const photos: Photo[] = files.map((src, i) => {
    const name = fileName(src)
    let pid = stem(name)
    if (used.has(pid)) pid = name
    used.add(pid)
    const note = photoNotes[pid]
    const [width, height] = imageSizes[src] ?? [1080, 1620]
    return {
      id: pid,
      src: photoUrl(src),
      width,
      height,
      // 照片描述（給 Google 圖片搜尋、AI、螢幕閱讀器）：info.txt 沒寫「照片描述 03」時自動產生，
      // 例如「被遺忘之人 — Emotional portrait of Hsin by PHILTOSHOP, Taipei (photo 1 of 10)」
      alt: note?.alt ?? autoAlt(title, categoryId, pick(t, '模特'), i + 1, files.length),
      caption: note?.caption,
    }
  })
  const wantedCover = stem(pick(t, '封面'))
  const cover = photos.find((p) => p.id === wantedCover) ?? photos[0]
  return {
    id: anchorFrom(folderName),
    categoryId,
    folder,
    folderName,
    title,
    titleLines,
    model: pick(t, '模特'),
    instagram: instagramLinks(t['IG']),
    date: pick(t, '日期'),
    description: pick(t, '介紹'),
    // 分類「作品順序」沒列到時才用這個；沒寫順序的作品排在有寫的後面，依資料夾名稱
    order: num(t['順序'], 1000 + index),
    published: yes(t['顯示']),
    coverPhotoId: cover?.id ?? '',
    requestedCover: wantedCover,
    photoNotes,
    photos,
  }
}

/** 全部作品（含不顯示的），依資料夾自動建立 */
export const allProjects: Project[] = Object.keys(imageFolders)
  .filter((f) => f.startsWith('works/') && f.split('/').length === 3)
  .map((f, i) => buildProject(f, i))
  .filter((p): p is Project => Boolean(p))

/**
 * 作品在分類「作品順序」清單中的位置（資料夾名稱或標題都可以，不分大小寫）；沒列到＝排在清單後面
 */
function listRank(p: Project): number {
  const list = getCategory(p.categoryId)?.seriesOrder ?? []
  const i = list.findIndex((name) => name === p.folderName || sameName(name, p.folderName) || sameName(name, p.title))
  return i === -1 ? Number.POSITIVE_INFINITY : i
}

/**
 * 取得某分類「要顯示」的作品，依順序排列：
 *   1. 分類 info.txt 的「作品順序」清單（建議用這個，一個地方就能排好）
 *   2. 沒列在清單裡的，再依各作品 info.txt 的「順序」、資料夾名稱
 */
export function getPublishedProjects(categoryId: CategoryId): Project[] {
  return allProjects
    .filter((p) => p.categoryId === categoryId && p.published)
    .sort(
      (a, b) =>
        listRank(a) - listRank(b) || a.order - b.order || a.id.localeCompare(b.id, 'en', { numeric: true }),
    )
}

/**
 * 依名稱取得作品：可以寫資料夾名稱、網址錨點或標題（不分大小寫，空白＝連字號）。
 * 可指定分類，避免不同分類有同名的作品。
 */
export function getProject(name: string, categoryId?: string): Project | undefined {
  const inCategory = allProjects.filter((p) => !categoryId || p.categoryId === categoryId)
  return (
    inCategory.find((p) => p.id === name || p.folderName === name) ??
    inCategory.find((p) => sameName(p.folderName, name)) ??
    inCategory.find((p) => sameName(p.title, name))
  )
}

/** 依 { projectId, photoId } 取得照片；photoId 留空＝該作品的封面 */
export function getPhoto(ref: PhotoRef, categoryId?: string): Photo | undefined {
  const project = getProject(ref.projectId, categoryId)
  if (!project) return undefined
  if (!ref.photoId) return getCoverPhoto(project)
  return project.photos.find((ph) => ph.id === ref.photoId)
}

/** 作品封面：找不到時退回第一張 */
export function getCoverPhoto(project: Project): Photo | undefined {
  return project.photos.find((ph) => ph.id === project.coverPhotoId) ?? project.photos[0]
}

/** 照片總數格式化，例如 6 → "06 PHOTOS"、1 → "01 PHOTO" */
export function formatPhotoCount(count: number): string {
  return `${String(count).padStart(2, '0')} ${count === 1 ? 'PHOTO' : 'PHOTOS'}`
}
