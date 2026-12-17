// 1080x1920 canvas. App UIs cover the top 250 px, bottom 420 px and right 160 px.
export const W = 1080, H = 1920;
export const SAFE = { top: 250, bottom: H - 420, left: 0, right: W - 160 };
export const SAFE_CX = (SAFE.left + SAFE.right) / 2;   // 460: horizontal centre of the safe area
export const SAFE_CY = (SAFE.top + SAFE.bottom) / 2;   // 875
