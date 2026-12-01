import { create } from "zustand";
import { persist } from "zustand/middleware";

export type NavModule =
  | "pulse"
  | "vault"
  | "agent"
  | "project"
  | "widget"
  | "appstore";

interface NavigationState {
  currentModule: NavModule;
  setModule: (module: NavModule) => void;
}

export const useNavigationStore = create<NavigationState>()(
  persist(
    (set) => ({
      currentModule: "pulse",
      setModule: (module) => set({ currentModule: module }),
    }),
    {
      name: "feiyundesk-navigation",
    }
  )
);
