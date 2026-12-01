import { useState, useEffect } from "react";
import { Minus, Square, X } from "lucide-react";
import { isTauri } from "@/lib/env";

interface TitleBarProps {
  onCloseRequest?: () => void;
}

/* 还原图标：两个重叠小方块 */
function RestoreIcon({ size = 12 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
    >
      <rect x="2" y="4" width="8" height="8" rx="1" />
      <rect x="5" y="1" width="8" height="8" rx="1" />
    </svg>
  );
}

export function TitleBar({ onCloseRequest }: TitleBarProps) {
  const inTauri = isTauri();
  const [isMaximized, setIsMaximized] = useState(false);

  /* 监听最大化状态 */
  useEffect(() => {
    if (!inTauri) return;
    let unlisten: (() => void) | undefined;

    const setup = async () => {
      const { getCurrentWebviewWindow } = await import(
        "@tauri-apps/api/webviewWindow"
      );
      const webview = getCurrentWebviewWindow();
      const max = await webview.isMaximized();
      setIsMaximized(max);

      unlisten = await webview.onResized(async () => {
        const m = await webview.isMaximized();
        setIsMaximized(m);
      });
    };

    setup();
    return () => {
      if (unlisten) unlisten();
    };
  }, [inTauri]);

  const handleMinimize = () => {
    if (inTauri) {
      import("@tauri-apps/api/webviewWindow").then((m) =>
        m.getCurrentWebviewWindow().minimize()
      );
    }
  };

  const handleMaximize = () => {
    if (inTauri) {
      import("@tauri-apps/api/webviewWindow").then((m) =>
        m.getCurrentWebviewWindow().toggleMaximize()
      );
    }
  };

  const handleClose = () => {
    if (inTauri && onCloseRequest) {
      onCloseRequest();
    } else if (inTauri) {
      import("@tauri-apps/api/webviewWindow").then((m) =>
        m.getCurrentWebviewWindow().close()
      );
    }
  };

  return (
    <div
      data-tauri-drag-region
      className="h-9 flex items-center justify-between px-3 shrink-0 border-b border-border-subtle"
      style={{ background: "var(--surface-overlay)" }}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-2" data-tauri-drag-region>
        <span
          className="text-sm font-bold tracking-tight"
          style={{ color: "var(--color-primary)" }}
        >
          Fy
        </span>
        <span className="text-[13px] font-medium text-text-primary">
          飞云工作台
        </span>
        {!inTauri && (
          <span
            className="text-[10px] text-text-muted px-1.5 py-0.5 rounded"
            style={{
              background: "var(--surface-elevated)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            浏览器预览
          </span>
        )}
      </div>

      {/* 窗口控制按钮 */}
      <div className="flex items-center gap-0.5">
        <button
          onClick={handleMinimize}
          className="w-7 h-7 flex items-center justify-center rounded-md text-text-secondary hover:text-text-primary hover:bg-surface-elevated transition-all duration-150"
        >
          <Minus size={14} />
        </button>

        <button
          onClick={handleMaximize}
          className="w-7 h-7 flex items-center justify-center rounded-md text-text-secondary hover:text-text-primary hover:bg-surface-elevated transition-all duration-150"
        >
          {isMaximized ? (
            <RestoreIcon size={12} />
          ) : (
            <Square size={12} />
          )}
        </button>

        <button
          onClick={handleClose}
          className="w-7 h-7 flex items-center justify-center rounded-md text-text-secondary hover:text-red-400 hover:bg-red-500/10 transition-all duration-150"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
