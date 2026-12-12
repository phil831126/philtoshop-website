# SEO／GEO：讓 Google 與 AI 搜尋找得到你

> **平常不需要做任何事**：照片放進資料夾、改 info.txt、推送到 GitHub，建置時就會自動更新以下所有內容。

## 自動做了什麼

| 項目 | 用途 | 在哪裡 |
| --- | --- | --- |
| 每一頁先做成完整 HTML | Google、ChatGPT、Claude、Perplexity 等不用執行程式就讀得到作品名稱、模特、照片 | `scripts/prerender.mjs`（`npm run build` 最後一步） |
| 每頁自己的標題與說明 | 搜尋結果顯示的標題、摘要 | `src/data/seo.ts` |
| 連結預覽（Open Graph） | 貼到 IG、LINE、FB 時的圖片與文字；分類頁用該分類第一張照片 | 同上 |
| 結構化資料（JSON-LD） | 告訴搜尋引擎「這是台北攝影師 Phil 的作品集」、每組作品的模特與日期、照片版權 | 同上 |
| `sitemap.xml` | 所有網址與作品照片清單（Google 圖片搜尋） | 建置時產生 |
| `robots.txt` | 允許所有搜尋引擎與 AI 讀取 | 建置時產生 |
| `llms.txt` | 給 AI 讀的網站摘要：介紹、聯絡方式、每組作品 | 建置時產生 |
| 照片描述（alt） | 沒寫「照片描述 03」時自動產生，例如「被遺忘之人 — Emotional portrait of Hsin by PHILTOSHOP, Taipei (photo 1 of 10)」 | `src/data/projects/index.ts` |
| 真正的 404 | 打錯的網址回傳 404，不會被當成重複頁面 | `dist/404.html`＋`vercel.json` 的 `cleanUrls` |

## 可以自己調整的文字（選填，留空＝自動）

| 想改什麼 | 檔案 | 欄位 |
| --- | --- | --- |
| 首頁在搜尋結果的標題 | `public/images/info.txt` | 首頁標題 |
| 網站介紹（首頁搜尋摘要、llms.txt 開頭） | `public/images/info.txt` | 網站介紹 |
| 分類頁的搜尋摘要 | `public/images/works/<分類>/info.txt` | 介紹（自動再加上各組作品名稱與模特） |
| 某張照片的描述 | `public/images/works/<分類>/<作品>/info.txt` | 照片描述 03：文字 |
| 作品的一句介紹（AI 會引用） | 同上 | 介紹 |

**寫作建議**：AI 搜尋喜歡「具體、可引用」的句子。作品的「介紹」寫一兩句：拍攝地點、主題、氛圍（例如「在淡水海邊拍攝的夏日人像」），比空白更容易被搜尋到。

## 上線後要做的一次性設定（需要你本人操作）

1. 到 [Google Search Console](https://search.google.com/search-console) 新增資源 `https://www.philtoshop.com`，用 DNS 或 HTML 檔驗證。
2. 在「Sitemap」提交 `https://www.philtoshop.com/sitemap.xml`。
3. （選用）[Bing Webmaster Tools](https://www.bing.com/webmasters) 可以直接從 Google Search Console 匯入；ChatGPT 搜尋部分使用 Bing 的資料。

## 檢查工具

- 結構化資料：<https://search.google.com/test/rich-results>
- 連結預覽：<https://developers.facebook.com/tools/debug/>
