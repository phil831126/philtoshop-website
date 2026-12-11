<!--
【控制畫面】全站所有照片（首頁、Works、分類相簿、大圖、About）
【負責功能】顯示一張照片：寫入寬高避免版面跳動、延遲載入、淡入、載入失敗時顯示穩定的替代區塊。
            正式網站會優先給瀏覽器 WebP 小檔（800／1200 寬與原尺寸，建置時自動產生，見 scripts/webp-variants.mjs），
            瀏覽器依 sizes（照片在畫面上約多寬）挑最小夠用的一張，手機就不用下載整張大圖；
            不支援 WebP 的瀏覽器、以及開發模式（npm.cmd run dev，沒有 WebP 檔）則直接顯示原本的 JPG。
【資料來源】由上層元件傳入 Photo 資料（src/data）。
【常見修改】不需要修改；照片內容請改資料檔。
【注意事項】使用時請傳 sizes，例如 "(max-width: 767px) 92vw, 40vw"，瀏覽器才知道該挑哪個尺寸。
            fit="cover" 會裁切（首頁、總覽用），fit="contain" 完整顯示（分類相簿、大圖用）。
            外層容器負責決定尺寸與比例，這個元件只會填滿外層。
-->
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Photo } from '@/types/portfolio'

const props = withDefaults(
  defineProps<{
    photo: Photo
    fit?: 'cover' | 'contain'
    /** 裁切對焦位置；未傳入時使用 photo.objectPosition */
    position?: string
    /** 首屏主圖用 eager，其餘 lazy */
    loading?: 'lazy' | 'eager'
    priority?: 'high' | 'low' | 'auto'
    sizes?: string
  }>(),
  { fit: 'cover', loading: 'lazy', priority: 'auto', sizes: undefined, position: undefined },
)

/** 建置時產生的 WebP 寬度，要和 scripts/webp-variants.mjs 的 WIDTHS 一致 */
const WEBP_WIDTHS = [800, 1200]

/** WebP 版本的 srcset；開發模式或非 /images/ 的 JPG、PNG 則不提供（直接用原圖） */
const webpSrcset = computed(() => {
  if (import.meta.env.DEV) return undefined
  const [path, query] = props.photo.src.split('?')
  const match = /^(\/images\/.+)\.(jpe?g|png)$/i.exec(path ?? '')
  if (!match) return undefined
  const base = match[1]
  const q = query ? `?${query}` : ''
  const { width } = props.photo
  const list = WEBP_WIDTHS.filter((w) => w < width).map((w) => `${base}.${w}.webp${q} ${w}w`)
  list.push(`${base}.webp${q} ${width}w`)
  return list.join(', ')
})

const loaded = ref(false)
const failed = ref(false)

watch(
  () => props.photo.src,
  () => {
    loaded.value = false
    failed.value = false
  },
)

function onLoad() {
  loaded.value = true
}
function onError() {
  failed.value = true
}
</script>

<template>
  <span class="app-image" :class="{ 'is-loaded': loaded, 'is-failed': failed }">
    <picture v-if="!failed">
      <source v-if="webpSrcset" type="image/webp" :srcset="webpSrcset" :sizes="sizes" />
      <img
        :src="photo.src"
        :alt="photo.alt"
        :width="photo.width"
        :height="photo.height"
        :loading="loading"
        :fetchpriority="priority"
        :sizes="sizes"
        decoding="async"
        draggable="false"
        :style="{
          objectFit: fit,
          objectPosition: fit === 'cover' ? (position ?? photo.objectPosition ?? 'center') : 'center',
        }"
        @load="onLoad"
        @error="onError"
      />
    </picture>
    <span v-else class="app-image__fallback" role="img" :aria-label="photo.alt">
      <span class="app-image__fallback-text" aria-hidden="true">Image unavailable</span>
    </span>
  </span>
</template>

<style scoped>
.app-image {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--color-img-bg);
}

/* picture 只是包裝，不影響排版 */
.app-image picture {
  display: contents;
}

.app-image img {
  width: 100%;
  height: 100%;
  opacity: 0;
  transition: opacity 500ms var(--ease);
}

.app-image.is-loaded img {
  opacity: 1;
}

.app-image__fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  min-height: 80px;
  border: 1px dashed var(--color-line);
}

.app-image__fallback-text {
  font-size: 11px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--color-muted);
}

@media (prefers-reduced-motion: reduce) {
  .app-image img {
    transition: none;
  }
}
</style>
