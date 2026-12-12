/**
 * 【控制畫面】無（正式建置時使用，不會出現在網站上）
 * 【負責功能】把某個網址的頁面「先做成 HTML」：搜尋引擎、AI（ChatGPT、Claude、Perplexity…）
 *            不需要執行 JavaScript 也能讀到照片、標題、作品說明。由 scripts/prerender.mjs 呼叫。
 * 【常見修改】不需要修改。
 */
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createMemoryHistory } from 'vue-router'
import App from './App.vue'
import { createAppRouter } from './router'

export { pageHead, indexablePaths, pagePhotos, llmsText, SITE_URL } from './data/seo'

export async function render(url: string): Promise<string> {
  const router = createAppRouter(createMemoryHistory())
  const app = createSSRApp(App).use(router)
  await router.push(url)
  await router.isReady()
  return renderToString(app)
}
