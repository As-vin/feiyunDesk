import { useState } from "react";
import { StickyNote, BarChart3, Palette, Terminal, FolderOpen } from "lucide-react";
import { useNavigationStore } from "@/store/useNavigationStore";
import { isTauri } from "@/lib/env";
import { invoke } from "@tauri-apps/api/core";

const tools = [
  { id: "notes", icon: StickyNote, label: "记笔记" },
  { id: "chart", icon: BarChart3, label: "数据分析" },
  { id: "design", icon: Palette, label: "创意画板" },
  { id: "terminal", icon: Terminal, label: "终端" },
  { id: "files", icon: FolderOpen, label: "文件" },
];

export function ToolStrip() {
  const [tip, setTip] = useState<string | null>(null);
  const setModule = useNavigationStore((s) => s.setModule);

  const handleClick = async (id: string, label: string) => {
    switch (id) {
      case "notes":
        setModule("vault");
        break;
      case "chart":
        setModule("agent");
        break;
      case "design":
        setModule("widget");
        break;
      case "terminal":
        setModule("project");
        break;
      case "files":
        if (isTauri()) {
          try {
            await invoke("open_storage");
          } catch {
            setTip("打开文件管理器失败");
            setTimeout(() => setTip(null), 1500);
          }
        } else {
          setTip("文件管理功能需在桌面端使用");
          setTimeout(() => setTip(null), 1500);
        }
        break;
      default:
        setTip(`${label} 功能即将上线`);
        setTimeout(() => setTip(null), 1500);
    }
  };

  return (
    <div className="relative">
      {tip && (
        <div
          className="absolute left-1/2 -translate-x-1/2 -top-8 px-2.5 py-1 text-[11px] whitespace-nowrap toast-enter tooltip-inner"
        >
          {tip}
        </div>
      )}
      <div className="flex items-center gap-5">
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.id}
              onClick={() => handleClick(tool.id, tool.label)}
              className="tool-icon"
              title={tool.label}
            >
              <Icon size={20} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
