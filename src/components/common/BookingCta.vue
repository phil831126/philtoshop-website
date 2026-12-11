<!--
【控制畫面】首頁最下方、每個分類頁最下方的「預約拍攝」區塊
【負責功能】小標、大標、選填說明、毛玻璃按鈕（另開分頁前往委託表單）。
【資料來源】src/data/site.ts 的 booking（文字改 public/images/info.txt 的「預約…」欄位）。
【常見修改】文字：public/images/info.txt；上下留白：本檔 .booking 的 padding。
【注意事項】委託表單沒填時，整個區塊不顯示，不會產生壞掉的連結。按鈕樣式共用 base.css 的 .glass-btn。
-->
<script setup lang="ts">
import { booking } from '@/data/site'
import IconArrow from '@/components/common/IconArrow.vue'

/** divided：上方加一條細線（首頁用；分類頁最後一組作品下方已經有線，不用再加） */
defineProps<{ divided?: boolean }>()
</script>

<template>
  <section v-if="booking.url" class="booking" :class="{ 'booking--divided': divided }" aria-labelledby="booking-title">
    <p class="eyebrow booking__eyebrow">{{ booking.eyebrow }}</p>
    <h2 id="booking-title" class="booking__title">{{ booking.title }}</h2>
    <p v-if="booking.text" class="booking__text">{{ booking.text }}</p>
    <a :href="booking.url" target="_blank" rel="noopener noreferrer" class="glass-btn booking__btn">
      {{ booking.buttonLabel }}
      <IconArrow direction="up-right" :size="16" />
      <span class="visually-hidden"> (opens in a new tab)</span>
    </a>
  </section>
</template>

<style scoped>
.booking {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  margin-top: calc(6 * var(--u));
  padding: calc(6 * var(--u)) 0 calc(1 * var(--u));
}

.booking--divided {
  border-top: 1px solid var(--color-line);
}

.booking__eyebrow {
  color: var(--color-muted);
}

.booking__title {
  margin-top: calc(1.6 * var(--u));
  max-width: 22ch;
  font-size: max(28px, calc(3.6 * var(--u)));
  line-height: 1.18;
  font-weight: 400;
  color: var(--color-text);
}

.booking__text {
  margin-top: calc(1.6 * var(--u));
  max-width: 40ch;
  font-size: var(--fs-body);
  line-height: 1.7;
  color: var(--color-text-soft);
}

.booking__btn {
  margin-top: calc(3 * var(--u));
}

@media (max-width: 767.98px) {
  .booking {
    margin-top: 48px;
    padding-top: 48px;
  }
  .booking:not(.booking--divided) {
    margin-top: 8px;
  }
  .booking__title {
    margin-top: 14px;
  }
  .booking__text {
    margin-top: 14px;
  }
  .booking__btn {
    margin-top: 28px;
  }
}
</style>
