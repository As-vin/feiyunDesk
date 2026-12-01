/**
 * 检测当前是否在 Tauri 桌面环境中运行
 * 浏览器中 window.__TAURI_INTERNALS__ 不存在
 */
export function isTauri(): boolean {
  return typeof window !== "undefined" &&
    // @ts-expect-error __TAURI_INTERNALS__ 是 Tauri 注入的全局变量
    typeof window.__TAURI_INTERNALS__ !== "undefined";
}
