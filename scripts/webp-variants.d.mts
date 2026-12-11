// 型別宣告：讓 vite.config.ts 可以使用 webp-variants.mjs（不需要修改）
export const WIDTHS: number[]
export const QUALITY: number
export function createWebpVariants(
  distImagesDir: string,
): Promise<{ count: number; jpgBytes: number; smallBytes: number; failed: { file: string; message: string }[] }>
