import { useState, useEffect, useRef, useCallback } from "react";
import {
  Search,
  LayoutGrid,
  Wrench,
  Paintbrush,
  Zap,
  Settings,
  Star,
  Shield,
  Play,
  Download,
  X,
  PackageMinus,
  CheckCircle2,
} from "lucide-react";
import { useTaskStore } from "@/store/useTaskStore";

interface AppItem {
  id: string;
  name: string;
  developer: string;
  version: string;
  description: string;
  category: "dev" | "design" | "efficiency" | "system";
  rating: number;
  size: number; // MB
  color: string;
}

const apps: AppItem[] = [
  { id: "a1", name: "飞云笔记", developer: "官方", version: "v1.0.0", description: "轻量级 Markdown 笔记工具，支持实时同步与标签管理", category: "efficiency", rating: 4.8, size: 24, color: "oklch(55% 0.18 255)" },
  { id: "a2", name: "Git 可视化", developer: "社区", version: "v0.9.2", description: "图形化 Git 操作面板，分支管理一目了然", category: "dev", rating: 4.5, size: 18, color: "oklch(55% 0.18 25)" },
  { id: "a3", name: "API 测试器", developer: "社区", version: "v2.1.0", description: "REST API 调试工具，支持环境变量与脚本断言", category: "dev", rating: 4.6, size: 32, color: "oklch(60% 0.15 145)" },
  { id: "a4", name: "色彩实验室", developer: "官方", version: "v1.2.0", description: "配色方案生成与管理，支持 OKLCH 色彩空间转换", category: "design", rating: 4.7, size: 12, color: "oklch(60% 0.18 340)" },
  { id: "a5", name: "系统清理", developer: "官方", version: "v1.0.0", description: "一键清理系统缓存、临时文件与过期日志", category: "system", rating: 4.4, size: 8, color: "oklch(55% 0.16 300)" },
  { id: "a6", name: "番茄时钟", developer: "社区", version: "v1.3.0", description: "专注时间管理，番茄工作法计时器与统计", category: "efficiency", rating: 4.9, size: 6, color: "oklch(65% 0.14 80)" },
  { id: "a7", name: "JSON 格式化", developer: "社区", version: "v0.5.0", description: "JSON 格式化、验证与差异对比工具", category: "dev", rating: 4.3, size: 4, color: "oklch(55% 0.18 255)" },
  { id: "a8", name: "图标库", developer: "官方", version: "v2.0.0", description: "十万+矢量图标搜索与导出，支持 SVG / PNG", category: "design", rating: 4.6, size: 45, color: "oklch(60% 0.18 340)" },
];

const categories = [
  { id: "all", label: "全部", icon: LayoutGrid },
  { id: "dev", label: "开发", icon: Wrench },
  { id: "design", label: "设计", icon: Paintbrush },
  { id: "efficiency", label: "效率", icon: Zap },
  { id: "system", label: "系统", icon: Settings },
];

type InstallState =
  | { type: "idle" }
  | { type: "downloading"; progress: number; speed: string }
  | { type: "installed" };

/* 环形进度条 */
function CircleProgress({ percent, color, size = 36 }: { percent: number; color: string; size?: number }) {
  const stroke = 3;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (percent / 100) * c;
  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border-subtle)" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color}
          strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.3s ease" }}
        />
      </svg>
      <span className="absolute text-[9px] font-medium" style={{ color }}>{Math.round(percent)}%</span>
    </div>
  );
}

export function AppStorePage() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [installedIds, setInstalledIds] = useState<Set<string>>(new Set(["a1"]));
  const [installStates, setInstallStates] = useState<Record<string, InstallState>>({});
  const [hoveredApp, setHoveredApp] = useState<string | null>(null);
  const [hoverPos, setHoverPos] = useState<"top" | "bottom">("bottom");
  const [openApp, setOpenApp] = useState<string | null>(null);
  const timersRef = useRef<Record<string, number>>({});
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const { addDownload, updateDownload } = useTaskStore();

  const filtered = apps.filter((app) => {
    const matchSearch = app.name.toLowerCase().includes(search.toLowerCase()) || app.description.toLowerCase().includes(search.toLowerCase());
    const matchCategory = activeCategory === "all" || app.category === activeCategory;
    return matchSearch && matchCategory;
  });

  const handleInstall = useCallback((app: AppItem) => {
    const dlId = `dl-${app.id}-${Date.now()}`;
    setInstallStates((prev) => ({ ...prev, [app.id]: { type: "downloading", progress: 0, speed: "0 MB/s" } }));

    addDownload({
      id: dlId,
      name: app.name,
      size: app.size * 1024 * 1024,
      progress: 0,
      speed: "0 MB/s",
      status: "downloading",
    });

    let progress = 0;
    const interval = window.setInterval(() => {
      progress += Math.random() * 12 + 4;
      if (progress >= 100) {
        progress = 100;
        window.clearInterval(interval);
        delete timersRef.current[app.id];

        setInstallStates((prev) => ({ ...prev, [app.id]: { type: "installed" } }));
        setInstalledIds((prev) => new Set([...prev, app.id]));

        updateDownload(dlId, { progress: 100, status: "completed", speed: "0 MB/s" });
        // 不再自动删除任务记录
      } else {
        const speed = `${(Math.random() * 4 + 0.5).toFixed(1)} MB/s`;
        setInstallStates((prev) => ({ ...prev, [app.id]: { type: "downloading", progress, speed } }));
        updateDownload(dlId, { progress, speed, status: "downloading" });
      }
    }, 400);

    timersRef.current[app.id] = interval;
  }, [addDownload, updateDownload]);

  const handleUninstall = (appId: string) => {
    setInstalledIds((prev) => {
      const next = new Set(prev);
      next.delete(appId);
      return next;
    });
    setInstallStates((prev) => {
      const next = { ...prev };
      delete next[appId];
      return next;
    });
  };

  const handleMouseEnter = (appId: string) => {
    setHoveredApp(appId);
    const el = itemRefs.current[appId];
    if (el) {
      const rect = el.getBoundingClientRect();
      setHoverPos(rect.top < 160 ? "bottom" : "top");
    }
  };

  useEffect(() => {
    return () => {
      Object.values(timersRef.current).forEach(window.clearInterval);
    };
  }, []);

  return (
    <div className="flex flex-col h-full p-5">
      {/* 标题 + 搜索 */}
      <div className="flex items-center justify-between mb-5 gap-4">
        <div>
          <h2 className="text-[18px] font-semibold tracking-tight" style={{ color: "var(--text-primary)" }}>应用市场</h2>
          <p className="text-[12px] mt-0.5" style={{ color: "var(--text-muted)" }}>发现与安装扩展应用</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-2 rounded-full border w-64" style={{ borderColor: "var(--border-subtle)", background: "var(--surface-overlay)" }}>
          <Search size={15} style={{ color: "var(--text-muted)" }} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜索应用..."
            className="bg-transparent outline-none text-[13px] flex-1"
            style={{ color: "var(--text-secondary)" }}
          />
          {search && (
            <button onClick={() => setSearch("")} className="text-text-muted hover:text-text-secondary transition-colors">
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* 分类 */}
      <div className="flex items-center gap-2 mb-5">
        {categories.map((c) => {
          const Icon = c.icon;
          return (
            <button
              key={c.id}
              onClick={() => setActiveCategory(c.id)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium transition-all"
              style={{
                color: activeCategory === c.id ? "#fff" : "var(--text-secondary)",
                background: activeCategory === c.id ? "var(--color-primary)" : "var(--surface-overlay)",
              }}
            >
              <Icon size={13} />
              {c.label}
            </button>
          );
        })}
      </div>

      {/* 应用网格 */}
      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3" style={{ color: "var(--text-muted)" }}>
            <Search size={40} />
            <span className="text-[14px]">未找到匹配的应用</span>
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-4 pb-4">
            {filtered.map((app) => {
              const isInstalled = installedIds.has(app.id);
              const state = installStates[app.id] ?? { type: "idle" };
              const isHover = hoveredApp === app.id;
              const tooltipOnTop = hoverPos === "top";

              return (
                <div
                  key={app.id}
                  ref={(el) => { itemRefs.current[app.id] = el; }}
                  className="group relative flex flex-col items-center gap-2 p-3 rounded-2xl transition-all duration-300"
                  style={{
                    background: isHover ? "var(--surface-overlay)" : "transparent",
                    border: isHover ? "1px solid var(--border-subtle)" : "1px solid transparent",
                  }}
                  onMouseEnter={() => handleMouseEnter(app.id)}
                  onMouseLeave={() => setHoveredApp(null)}
                >
                  {/* 图标 */}
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center text-xl font-bold text-white shadow-lg transition-transform duration-300 group-hover:scale-110"
                    style={{ background: app.color }}
                  >
                    {app.name[0]}
                  </div>

                  {/* 名称 */}
                  <span className="text-[12px] font-medium text-center leading-tight" style={{ color: "var(--text-primary)" }}>
                    {app.name}
                  </span>

                  {/* 评分 */}
                  <div className="flex items-center gap-0.5">
                    <Star size={10} style={{ color: "var(--color-primary)", fill: "var(--color-primary)" }} />
                    <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>{app.rating}</span>
                  </div>

                  {/* 安装按钮 / 进度条 / 打开卸载 */}
                  {state.type === "downloading" ? (
                    <div className="flex items-center gap-2">
                      <CircleProgress percent={state.progress} color={app.color} size={36} />
                      <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>{state.speed}</span>
                    </div>
                  ) : isInstalled ? (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setOpenApp(app.id)}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-all hover:opacity-90"
                        style={{ background: app.color, color: "#fff" }}
                      >
                        <Play size={10} />
                        打开
                      </button>
                      <button
                        onClick={() => handleUninstall(app.id)}
                        className="flex items-center gap-1 px-2 py-1 rounded-full text-[10px] transition-colors hover:bg-surface-overlay border"
                        style={{ color: "var(--text-muted)", borderColor: "var(--border-subtle)" }}
                        title="卸载"
                      >
                        <PackageMinus size={10} />
                        卸载
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleInstall(app)}
                      className="flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-medium transition-all hover:opacity-90"
                      style={{ background: "var(--surface-elevated)", color: "var(--text-secondary)", border: "1px solid var(--border-subtle)" }}
                    >
                      <Download size={10} />
                      安装
                    </button>
                  )}

                  {/* 悬停详情浮层 — 智能位置 */}
                  {isHover && (
                    <div
                      className="absolute z-40 w-56 p-3 rounded-xl shadow-2xl border"
                      style={{
                        background: "var(--surface-solid)",
                        borderColor: "var(--border-subtle)",
                        ...(tooltipOnTop
                          ? { bottom: "calc(100% + 8px)", left: "50%", transform: "translateX(-50%)", animation: "fadeInUp 0.2s ease-out" }
                          : { top: "calc(100% + 8px)", left: "50%", transform: "translateX(-50%)", animation: "fadeInDown 0.2s ease-out" }
                        ),
                      }}
                      onMouseEnter={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold text-white" style={{ background: app.color }}>
                          {app.name[0]}
                        </div>
                        <div>
                          <div className="text-[13px] font-medium" style={{ color: "var(--text-primary)" }}>{app.name}</div>
                          <div className="text-[10px] flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
                            <Shield size={9} />
                            {app.developer} · {app.version}
                          </div>
                        </div>
                      </div>
                      <p className="text-[11px] leading-relaxed mb-2" style={{ color: "var(--text-secondary)" }}>{app.description}</p>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1">
                          <Star size={10} style={{ color: "var(--color-primary)", fill: "var(--color-primary)" }} />
                          <span className="text-[11px] font-medium" style={{ color: "var(--text-primary)" }}>{app.rating}</span>
                        </div>
                        <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>{app.size} MB</span>
                      </div>
                      {/* 小三角 */}
                      <div
                        className="absolute left-1/2 -translate-x-1/2 w-2 h-2 rotate-45"
                        style={{
                          background: "var(--surface-solid)",
                          ...(tooltipOnTop
                            ? { borderRight: "1px solid var(--border-subtle)", borderBottom: "1px solid var(--border-subtle)", bottom: "-5px" }
                            : { borderLeft: "1px solid var(--border-subtle)", borderTop: "1px solid var(--border-subtle)", top: "-5px" }
                          ),
                        }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 打开应用提示弹窗 */}
      {openApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={() => setOpenApp(null)}>
          <div className="absolute inset-0" style={{ background: "oklch(0% 0 0 / 0.3)" }} />
          <div className="relative z-10 flex flex-col items-center gap-3 p-8 rounded-2xl glass-modal" onClick={(e) => e.stopPropagation()} style={{ minWidth: 280 }}>
            <CheckCircle2 size={40} style={{ color: "var(--color-primary)" }} />
            <span className="text-[15px] font-medium" style={{ color: "var(--text-primary)" }}>
              {apps.find((a) => a.id === openApp)?.name} 已启动
            </span>
            <button
              onClick={() => setOpenApp(null)}
              className="px-5 py-2 rounded-full text-[13px] font-medium text-white transition-opacity hover:opacity-90"
              style={{ background: "var(--color-primary)" }}
            >
              知道了
            </button>
          </div>
        </div>
      )}

      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateX(-50%) translateY(6px); }
          to { opacity: 1; transform: translateX(-50%) translateY(0); }
        }
        @keyframes fadeInDown {
          from { opacity: 0; transform: translateX(-50%) translateY(-6px); }
          to { opacity: 1; transform: translateX(-50%) translateY(0); }
        }
      `}</style>
    </div>
  );
}
