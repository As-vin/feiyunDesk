import { useState } from "react";
import { Minus, X, LogOut } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { TitleBar } from "./components/TitleBar";
import { Sidebar } from "./components/Sidebar";
import { BottomBar } from "./components/BottomBar";
import { AiFab } from "./components/AiFab";
import { PulsePage } from "./components/pages/PulsePage";
import { VaultPage } from "./components/pages/VaultPage";
import { AgentPage } from "./components/pages/AgentPage";
import { ProjectPage } from "./components/pages/ProjectPage";
import { WidgetPage } from "./components/pages/WidgetPage";
import { AppStorePage } from "./components/pages/AppStorePage";
import { useNavigationStore } from "./store/useNavigationStore";
import { isTauri } from "@/lib/env";

function App() {
  const { currentModule } = useNavigationStore();
  const [aiOpen, setAiOpen] = useState(false);
  const [closeConfirm, setCloseConfirm] = useState(false);

  const handleCloseRequest = () => setCloseConfirm(true);

  const handleMinimizeToTray = () => {
    if (isTauri()) {
      import("@tauri-apps/api/webviewWindow").then((m) =>
        m.getCurrentWebviewWindow().hide()
      );
    }
    setCloseConfirm(false);
  };

  const handleExitApp = () => {
    if (isTauri()) {
      import("@tauri-apps/api/webviewWindow").then((m) =>
        m.getCurrentWebviewWindow().close()
      );
    }
    setCloseConfirm(false);
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden select-none" style={{ background: 'var(--surface-floor)' }}>
      <TitleBar onCloseRequest={handleCloseRequest} />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main data-tauri-drag-region className="flex-1 flex flex-col overflow-hidden relative">
          <div className="flex-1 overflow-hidden relative">
            <AnimatePresence mode="wait">
              {currentModule === "pulse" && (
                <motion.div
                  key="pulse"
                  className="absolute inset-0"
                  initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -4, filter: "blur(2px)" }}
                  transition={{ duration: 0.25, ease: [0.25, 0.46, 0.45, 0.94] }}
                >
                  <PulsePage aiOpen={aiOpen} onToggleAi={() => setAiOpen((v) => !v)} />
                </motion.div>
              )}
              {currentModule === "vault" && (
                <motion.div
                  key="vault"
                  className="absolute inset-0"
                  initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -4, filter: "blur(2px)" }}
                  transition={{ duration: 0.25, ease: [0.25, 0.46, 0.45, 0.94] }}
                >
                  <VaultPage />
                </motion.div>
              )}
              {currentModule === "agent" && (
                <motion.div
                  key="agent"
                  className="absolute inset-0"
                  initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -4, filter: "blur(2px)" }}
                  transition={{ duration: 0.25, ease: [0.25, 0.46, 0.45, 0.94] }}
                >
                  <AgentPage />
                </motion.div>
              )}
              {currentModule === "project" && (
                <motion.div
                  key="project"
                  className="absolute inset-0"
                  initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -4, filter: "blur(2px)" }}
                  transition={{ duration: 0.25, ease: [0.25, 0.46, 0.45, 0.94] }}
                >
                  <ProjectPage />
                </motion.div>
              )}
              {currentModule === "widget" && (
                <motion.div
                  key="widget"
                  className="absolute inset-0"
                  initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -4, filter: "blur(2px)" }}
                  transition={{ duration: 0.25, ease: [0.25, 0.46, 0.45, 0.94] }}
                >
                  <WidgetPage />
                </motion.div>
              )}
              {currentModule === "appstore" && (
                <motion.div
                  key="appstore"
                  className="absolute inset-0"
                  initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -4, filter: "blur(2px)" }}
                  transition={{ duration: 0.25, ease: [0.25, 0.46, 0.45, 0.94] }}
                >
                  <AppStorePage />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 底部状态栏 */}
          <BottomBar />
          <AiFab open={aiOpen} onClose={() => setAiOpen(false)} />
        </main>
      </div>

      {/* 关闭确认弹窗 */}
      <AnimatePresence>
        {closeConfirm && (
          <motion.div
            className="fixed inset-0 z-[60] flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setCloseConfirm(false)}
          >
            <div
              className="absolute inset-0"
              style={{ background: "oklch(0% 0 0 / 0.4)" }}
            />
            <motion.div
              className="relative z-10 w-[400px] max-w-[90vw] flex flex-col items-center p-8 gap-6 glass-modal"
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.25, ease: [0.25, 0.46, 0.45, 0.94] }}
              onClick={(e) => e.stopPropagation()}
            >
            {/* 装饰圆环 */}
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center"
              style={{
                background: "oklch(var(--danger-500))",
                boxShadow: "0 4px 16px oklch(var(--danger-500) / 0.3)",
              }}
            >
              <LogOut size={24} style={{ color: "var(--color-text-inverse)" }} />
            </div>

            <div className="flex flex-col items-center gap-1.5">
              <h3
                className="text-[17px] font-semibold tracking-tight"
                style={{ color: "var(--text-primary)" }}
              >
                要离开飞云工作台吗？
              </h3>
              <p className="text-[13px] text-center leading-relaxed" style={{ color: "var(--text-muted)" }}>
                你可以选择最小化到托盘，或完全退出应用
              </p>
            </div>

            <div className="flex items-center gap-3 w-full">
              <button
                onClick={handleMinimizeToTray}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-200 hover:opacity-90 active:scale-[0.97]"
                style={{
                  background: "var(--surface-elevated)",
                  color: "var(--text-secondary)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <Minus size={14} />
                最小化到托盘
              </button>
              <button
                onClick={handleExitApp}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-200 hover:opacity-90 active:scale-[0.97]"
                style={{
                  background: "oklch(var(--danger-500))",
                  color: "var(--color-text-inverse)",
                  boxShadow: "0 4px 14px oklch(var(--danger-500) / 0.3)",
                }}
              >
                <X size={14} />
                退出应用
              </button>
            </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
