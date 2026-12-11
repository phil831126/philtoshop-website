/**
 * 【控制畫面】無（建置工具，不會被打包進網站）
 * 【負責功能】正式建置（npm run build、Vercel）時，替 dist/images/ 裡每張 JPG 另外做幾個 WebP 小檔：
 *   - 寬 800 px：手機用                例如 01.800.webp
 *   - 寬 1200 px：平板、高解析手機用    例如 01.1200.webp
 *   - 原尺寸 WebP：桌面、大圖用         例如 01.webp
 *   原照片寬度不到 800／1200 的，就不做那個尺寸。瀏覽器會依螢幕大小自動挑最小夠用的一張
 *   （見 src/components/common/AppImage.vue）；不支援 WebP 的瀏覽器仍然使用原本的 JPG。
 * 【什麼時候會執行】只在正式建置時（vite.config.ts 的 closeBundle）。開發模式（npm.cmd run dev）直接顯示 JPG。
 * 【常見修改】想調整尺寸或品質：改下方 WIDTHS、QUALITY。改 WIDTHS 時要同步修改 AppImage.vue 的 WEBP_WIDTHS。
 * 【注意事項】這些 WebP 只存在 dist/（建置輸出），不會放進 public/，也不會上傳到 GitHub；
 *            放照片的流程完全不變，照樣只要放 JPG。og-image.jpg、favicon 不在 images 資料夾，不會處理。
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import sharp from 'sharp'

/** 縮小版的寬度（px），要和 AppImage.vue 的 WEBP_WIDTHS 一致 */
export const WIDTHS = [800, 1200]
export const QUALITY = 78

const SOURCE_EXT = new Set(['.jpg', '.jpeg', '.png'])

function listImages(dir, out = []) {
  if (!fs.existsSync(dir)) return out
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name)
    if (e.isDirectory()) listImages(full, out)
    else if (SOURCE_EXT.has(path.extname(e.name).toLowerCase()) && !e.name.startsWith('.') && !e.name.startsWith('_')) out.push(full)
  }
  return out
}

/** 一張照片要產生的 WebP：[{ width（null＝原尺寸）, file }] */
function targetsFor(file, width) {
  const base = file.slice(0, -path.extname(file).length)
  const list = WIDTHS.filter((w) => w < width).map((w) => ({ width: w, file: `${base}.${w}.webp` }))
  list.push({ width: null, file: `${base}.webp` })
  return list
}

/** 轉一張照片；回傳最小那張 WebP 的大小（手機實際下載的大約就是這張） */
async function convert(file) {
  const meta = await sharp(file).metadata()
  // 手機直拍的旋轉標記：寬高要對調，才和網站讀到的寬高一致
  const width = (meta.orientation ?? 1) >= 5 ? meta.height : meta.width
  let smallest = Infinity
  for (const t of targetsFor(file, width)) {
    let img = sharp(file).rotate()
    if (t.width) img = img.resize({ width: t.width })
    const info = await img.webp({ quality: QUALITY, effort: 4 }).toFile(t.file)
    smallest = Math.min(smallest, info.size)
  }
  return smallest
}

/**
 * 處理 distImagesDir（通常是 dist/images）裡所有照片。
 * 回傳 { count: 照片張數, jpgBytes: 原 JPG 合計, smallBytes: 每張最小 WebP（多半是 800 寬）合計, failed: [{ file, message }] }
 */
export async function createWebpVariants(distImagesDir) {
  const files = listImages(distImagesDir)
  const failed = []
  let jpgBytes = 0
  let smallBytes = 0
  let next = 0
  const worker = async () => {
    while (next < files.length) {
      const file = files[next++]
      jpgBytes += fs.statSync(file).size
      try {
        const size = await convert(file)
        smallBytes += size
      } catch (err) {
        failed.push({ file: path.relative(distImagesDir, file), message: err instanceof Error ? err.message : String(err) })
      }
    }
  }
  // 同時處理多張，建置比較快
  const n = Math.max(2, Math.min(8, os.cpus().length))
  await Promise.all(Array.from({ length: n }, worker))
  return { count: files.length, jpgBytes, smallBytes, failed }
}
