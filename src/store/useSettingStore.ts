import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Spacing = "compact" | "default" | "loose";

// 常见字体列表（中西文）
export const commonFonts = [
  "Inter",
  "PingFang SC",
  "Microsoft YaHei",
  "JetBrains Mono",
  "SF Pro Display",
  "Helvetica Neue",
  "Arial",
  "Times New Roman",
  "Georgia",
  "Segoe UI",
  "Noto Sans SC",
  "Source Han Sans SC",
  "WenQuanYi Micro Hei",
  "SimSun",
  "FangSong",
  "KaiTi",
  "Consolas",
  "Fira Code",
  "Menlo",
  "Monaco",
  "Courier New",
  "STHeiti",
  "Hiragino Sans GB",
  "Droid Sans",
  "Roboto",
  "Open Sans",
  "Lato",
  "Ubuntu",
  "系统默认",
];

// 字号列表
export const fontSizeList = [10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 36, 40, 48, 56, 64, 72];

interface SettingState {
  fontFamily: string;
  fontSize: number;
  spacing: Spacing;
  installPath: string;
  downloadPath: string;

  setFontFamily: (font: string) => void;
  setFontSize: (size: number) => void;
  setSpacing: (spacing: Spacing) => void;
  setInstallPath: (path: string) => void;
  setDownloadPath: (path: string) => void;
  clearDownloads: () => string;
}

function applySettings(state: { fontFamily: string; fontSize: number; spacing: Spacing }) {
  const root = document.documentElement;
  const font =
    state.fontFamily === "系统默认"
      ? 'system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif'
      : `"${state.fontFamily}", system-ui, sans-serif`;
  root.style.setProperty("--font-sans", font);
  root.style.fontSize = `${state.fontSize}px`;
  root.setAttribute("data-spacing", state.spacing);
}

export const useSettingStore = create<SettingState>()(
  persist(
    (set, get) => ({
      fontFamily: "Inter",
      fontSize: 14,
      spacing: "default",
      installPath: "",
      downloadPath: "",

      setFontFamily: (fontFamily) => {
        const state = { ...get(), fontFamily };
        applySettings(state);
        set({ fontFamily });
      },

      setFontSize: (fontSize) => {
        const state = { ...get(), fontSize };
        applySettings(state);
        set({ fontSize });
      },

      setSpacing: (spacing) => {
        const state = { ...get(), spacing };
        applySettings(state);
        set({ spacing });
      },

      setInstallPath: (installPath) => set({ installPath }),
      setDownloadPath: (downloadPath) => set({ downloadPath }),

      clearDownloads: () => {
        let cleared = 0;
        for (const key in localStorage) {
          if (key.startsWith("feiyundesk-download-")) {
            const item = localStorage.getItem(key);
            if (item) cleared += item.length * 2;
            localStorage.removeItem(key);
          }
        }
        const mb = (cleared / 1024 / 1024).toFixed(2);
        return `${mb} MB`;
      },
    }),
    {
      name: "feiyundesk-settings",
      onRehydrateStorage: () => (state) => {
        if (state) {
          applySettings(state);
        }
      },
    }
  )
);

