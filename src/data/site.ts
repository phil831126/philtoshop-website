/**
 * 【控制畫面】全站：導覽列（品牌名稱、選單）、頁尾、瀏覽器分頁標題、聯絡連結
 * 【負責功能】品牌基本資訊與全站共用設定。
 * 【資料來源】✎ 文字請改 public/images/info.txt（網站名稱、副標、分頁標題、版權、Instagram、Email、委託表單）。
 *            這個檔案只負責讀取，平常不需要打開。
 * 【常見修改】導覽選單文字：nav 的 label（to 是網址，請勿隨意修改）
 * 【注意事項】Works 的六個分類選單會自動讀取各分類的 info.txt，不用在這裡重複填寫。
 *            Instagram／Email／委託表單 留空＝網站上不顯示，不會產生假的連結。
 */
import type { ContactLinks, NavItem } from '@/types/portfolio'
import { instagramLinks, pick, textFile } from './text'

const t = textFile('').fields

export const site = {
  brandName: pick(t, '網站名稱', 'PHILTOSHOP'),
  brandSubtitle: pick(t, '副標', 'PHOTOGRAPHY PORTFOLIO'),
  /** 瀏覽器分頁標題的後綴，例如「Emotional — PHILTOSHOP」 */
  titleSuffix: pick(t, '分頁標題', 'PHILTOSHOP'),
  copyrightName: pick(t, '版權', 'PHILTOSHOP'),
}

/** 主要導覽（只保留 Home、Works、About） */
export const nav: NavItem[] = [
  { label: 'Home', to: '/' },
  { label: 'Works', to: '/works' },
  { label: 'About', to: '/about' },
]

/** Instagram：可填帳號（@your_account、your_account）或完整網址 */
const ig = instagramLinks(pick(t, 'Instagram'))[0]

export const contact: ContactLinks = {
  instagramUrl: ig?.url ?? '',
  instagramLabel: ig ? pick(t, 'Instagram顯示文字', ig.label) : '',
  email: pick(t, 'Email').replace(/^mailto:/i, ''),
  // 只接受 https:// 開頭的網址，避免打錯產生壞掉或不安全的連結
  formUrl: /^https?:\/\//i.test(pick(t, '委託表單')) ? pick(t, '委託表單') : '',
  formLabel: pick(t, '委託表單顯示文字', '前往填寫'),
}

/**
 * 「預約拍攝」區塊（首頁最下方、每個分類頁最下方）與頁尾的預約按鈕。
 * 按鈕連到上面的「委託表單」；委託表單沒填時，整個預約區塊和頁尾按鈕都不顯示。
 * 文字改 public/images/info.txt 的「預約小標」「預約標題」「預約說明」「預約按鈕文字」「頁尾預約按鈕文字」。
 */
export const booking = {
  url: contact.formUrl,
  eyebrow: pick(t, '預約小標', 'Booking'),
  title: pick(t, '預約標題', 'Let’s make something of your own.'),
  text: pick(t, '預約說明'),
  buttonLabel: pick(t, '預約按鈕文字', 'Book a session'),
  footerLabel: pick(t, '頁尾預約按鈕文字', 'Booking'),
}
