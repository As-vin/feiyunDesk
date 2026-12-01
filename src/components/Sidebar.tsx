import { useState } from "react";
import {
  Activity,
  BookOpen,
  Bot,
  FolderKanban,
  Component,
  Store,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import { useNavigationStore, type NavModule } from "@/store/useNavigationStore";

const navItems: { id: NavModule; label: string; icon: typeof Activity }[] = [
  { id: "pulse", label: "仪表盘", icon: Activity },
  { id: "vault", label: "知识库", icon: BookOpen },
  { id: "agent", label: "智能 Agent", icon: Bot },
  { id: "project", label: "项目总控", icon: FolderKanban },
  { id: "widget", label: "创意工坊", icon: Component },
  { id: "appstore", label: "应用市场", icon: Store },
];

export function Sidebar() {
  const { currentModule, setModule } = useNavigationStore();
  const [expanded, setExpanded] = useState(false);

  return (
    <aside
      data-tauri-drag-region
      className="flex flex-col shrink-0 border-r border-border-subtle transition-all duration-200 ease-out"
      style={{ width: expanded ? 168 : 56, background: "var(--surface-elevated)" }}
    >
      <nav className="flex-1 py-3 overflow-y-auto flex flex-col gap-1 px-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentModule === item.id;
          return (
            <div key={item.id} className="relative group">
              <button
                onClick={() => setModule(item.id)}
                className={`sidebar-item ${isActive ? "active" : ""}`}
                style={{
                  justifyContent: expanded ? "flex-start" : "center",
                  padding: expanded ? "0 12px" : "0",
                  height: "40px",
                  borderRadius: "var(--radius-sm)",
                }}
              >
                <Icon size={19} className="shrink-0" strokeWidth={2} />
                {expanded && (
                  <span className="text-[13px] font-medium ml-2.5">{item.label}</span>
                )}
              </button>

              {!expanded && (
                <div className="absolute left-full top-1/2 -translate-y-1/2 ml-2 px-2.5 py-1.5 text-[12px] whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-150 z-50 tooltip-sidebar">
                  {item.label}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="py-2 flex justify-center border-t border-border-subtle">
        <button
          onClick={() => setExpanded(!expanded)}
          className="w-7 h-7 flex items-center justify-center rounded text-text-secondary hover:text-text-primary hover:bg-surface-overlay transition-all duration-150"
          title={expanded ? "收缩" : "展开"}
        >
          {expanded ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
        </button>
      </div>
    </aside>
  );
}