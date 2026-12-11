// 【控制畫面】無（建置設定）
// 【負責功能】Vite 開發伺服器與正式建置設定；設定 @ 代表 src 資料夾；
//            自動照片清單與文字：啟動時、public/images/ 內照片或 info.txt 有變動時，
//            自動更新 src/data/generated/images.ts 與 content.ts；
//            新的作品資料夾放進照片後，自動建立 info.txt 範本；正式建置時 info.txt 不會放上網站。
//            太大的照片（PNG、長邊超過 2000px、超過 500 KB）放進來就自動縮小成 JPG（見 scripts/optimize-images.mjs）。
//            正式建置時另外替每張照片做 800／1200 寬與原尺寸的 WebP（只在 dist/，手機會下載小檔；見 scripts/webp-variants.mjs）。
// 【注意事項】一般更新照片與文字不需要修改此檔。
import { fileURLToPath, URL } from 'node:url'
import path from 'node:path'
import fs from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import { createMissingSeriesInfo, writeManifest } from './scripts/image-manifest.mjs'
import { describe, kb, optimizeImages } from './scripts/optimize-images.mjs'
import { createWebpVariants } from './scripts/webp-variants.mjs'

const root = fileURLToPath(new URL('.', import.meta.url))

/** 照片放進資料夾就自動更新照片清單 */
function imageManifest(): Plugin {
  const imagesDir = path.join(root, 'public', 'images')
  let timer: ReturnType<typeof setTimeout> | undefined
  let running = false
  let pending = false
  const regenerate = (): void => {
    clearTimeout(timer)
    // 複製多張照片時會連續觸發，稍等一下再一次更新
    timer = setTimeout(async () => {
      // 正在處理上一批時，等它結束後再跑一次
      if (running) {
        pending = true
        return
      }
      running = true
      try {
        // 太大的照片先自動縮小（PNG 轉 JPG、長邊 2000px）；縮小後檔案變動會再觸發一次，屆時已經不用處理
        const optimized = await optimizeImages(root)
        if (optimized.changed.length) {
          console.log(`\n  🗜 已自動縮小 ${optimized.changed.length} 張照片：\n${optimized.changed.map((c) => `     - ${describe(c)}`).join('\n')}`)
        }
      } catch (err) {
        console.log(`  ⚠ 自動縮小照片失敗：${err instanceof Error ? err.message : err}`)
      }
      let { changed, scan, text } = writeManifest(root)
      // 新作品資料夾放進照片 → 自動建立 info.txt 範本（不覆蓋已有的檔案）
      const created = createMissingSeriesInfo(root, scan)
      if (created.length) {
        ;({ changed, text } = writeManifest(root))
        console.log(`\n  📝 新作品已自動建立文字檔（打開填「模特」「IG」「日期」）：\n${created.map((c) => `     - ${c}`).join('\n')}`)
      }
      if (changed) console.log('\n  📷 照片與文字已更新（public/images）\n')
      for (const p of text.problems) console.log(`  ⚠ ${p.file}${p.line ? ` 第 ${p.line} 行` : ''}：${p.message}`)
      running = false
      if (pending) {
        pending = false
        regenerate()
      }
    }, 300)
  }
  return {
    name: 'philtoshop-image-manifest',
    buildStart() {
      writeManifest(root)
    },
    // info.txt 只是給網站讀的原稿，不需要放上正式網站；另外替每張照片做手機用的 WebP 小檔
    async closeBundle() {
      const distImages = path.join(root, 'dist', 'images')
      const walk = (dir: string) => {
        if (!fs.existsSync(dir)) return
        for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, e.name)
          if (e.isDirectory()) walk(full)
          else if (e.name.toLowerCase() === 'info.txt') fs.rmSync(full)
        }
      }
      walk(distImages)
      const started = Date.now()
      const webp = await createWebpVariants(distImages)
      // 有照片轉檔失敗就停止建置：網頁會指向不存在的 WebP，那張照片會顯示不出來
      if (webp.failed.length) {
        throw new Error(`WebP 轉檔失敗：\n${webp.failed.map((f) => `  - ${f.file}：${f.message}`).join('\n')}`)
      }
      console.log(
        `\n  🖼 已產生 ${webp.count} 張照片的 WebP（${((Date.now() - started) / 1000).toFixed(1)} 秒）：` +
          `JPG 合計 ${kb(webp.jpgBytes)} → 手機版 WebP 合計 ${kb(webp.smallBytes)}\n`,
      )
    },
    configureServer(server) {
      regenerate()
      server.watcher.add(imagesDir)
      server.watcher.on('all', (_event, file) => {
        if (path.resolve(file).toLowerCase().startsWith(imagesDir.toLowerCase())) regenerate()
      })
    },
  }
}

export default defineConfig({
  plugins: [imageManifest(), vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    outDir: 'dist',
    // 程式、樣式、字型放在 /static/（舊版曾放在 /assets/ 並被瀏覽器長期快取，換路徑可避免拿到舊的錯誤檔案）
    assetsDir: 'static',
  },
})
