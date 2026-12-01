import { create } from "zustand";
import { persist } from "zustand/middleware";

export type AppTheme = "round" | "crisp" | "square" | "frosted";
export type ColorScheme = "light" | "dark";

interface ThemeState {
  appTheme: AppTheme;
  colorScheme: ColorScheme;
  reducedMotion: boolean;
  isDark: boolean;
  setAppTheme: (theme: AppTheme) => void;
  setColorScheme: (scheme: ColorScheme) => void;
  setReducedMotion: (reduced: boolean) => void;
  toggleColorScheme: () => void;
}

function applyTheme(state: {
  appTheme: AppTheme;
  colorScheme: ColorScheme;
  reducedMotion: boolean;
}) {
  const root = document.documentElement;
  root.setAttribute("data-app-theme", state.appTheme);

  if (state.reducedMotion) {
    root.setAttribute("data-reduced-motion", "true");
  } else {
    root.removeAttribute("data-reduced-motion");
  }

  const isDark = state.colorScheme === "dark";
  if (isDark) {
    root.setAttribute("data-theme", "dark");
  } else {
    root.removeAttribute("data-theme");
  }

  return isDark;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      appTheme: "round",
      colorScheme: "light",
      reducedMotion: false,
      isDark: false,

      setAppTheme: (appTheme) => {
        const state = { ...get(), appTheme };
        const isDark = applyTheme(state);
        set({ appTheme, isDark });
      },

      setColorScheme: (colorScheme) => {
        const state = { ...get(), colorScheme };
        const isDark = applyTheme(state);
        set({ colorScheme, isDark });
      },

      setReducedMotion: (reducedMotion) => {
        const state = { ...get(), reducedMotion };
        applyTheme(state);
        set({ reducedMotion });
      },

      toggleColorScheme: () => {
        const current = get().colorScheme;
        const next: ColorScheme = current === "light" ? "dark" : "light";
        const state = { ...get(), colorScheme: next };
        const isDark = applyTheme(state);
        set({ colorScheme: next, isDark });
      },
    }),
    {
      name: "feiyundesk-theme-v4",
      onRehydrateStorage: () => (state) => {
        if (state) {
          applyTheme(state as { appTheme: AppTheme; colorScheme: ColorScheme; reducedMotion: boolean });
        }
      },
    }
  )
);
