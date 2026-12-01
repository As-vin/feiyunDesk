import { useState, useEffect, useMemo } from "react";
import {
  Bot,
  Sun,
  Sunset,
  Moon,
  CalendarDays,
  Cpu,
  MemoryStick,
  Wifi,
  HardDrive,
  FolderKanban,
  FileText,
  Wrench,
  Download,
  CheckCircle2,
  Activity,
  ArrowUpRight,
} from "lucide-react";
import { Clock } from "@/components/Clock";
import { TodoList } from "@/components/TodoList";
import { useNavigationStore } from "@/store/useNavigationStore";
import { useTaskStore } from "@/store/useTaskStore";
import { isTauri } from "@/lib/env";
import { invoke } from "@tauri-apps/api/core";

interface PulsePageProps {
  aiOpen: boolean;
  onToggleAi: () => void;
}

function GreetingBar() {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const hour = now.getHours();
  const greeting = useMemo(() => {
    if (hour < 6) return { text: "夜深了，注意休息", icon: Moon };
    if (hour < 12) return { text: "早上好，开启高效的一天", icon: Sun };
    if (hour < 18) return { text: "下午好，保持专注", icon: Sunset };
    return { text: "晚上好，整理今日收获", icon: Moon };
  }, [hour]);

  const dateStr = now.toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });

  const Icon = greeting.icon;

  return (
    <div
      className="flex items-center justify-between px-4 py-3 rounded-xl border"
      style={{
        background: "oklch(from var(--surface-overlay) l c h / 0.5)",
        borderColor: "var(--border-subtle)",
      }}
    >
      <div className="flex items-center gap-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center"
          style={{ background: "oklch(from var(--color-primary) l c h / 0.1)" }}
        >
          <Icon size={20} style={{ color: "var(--color-primary)" }} />
        </div>
        <div className="flex flex-col">
          <span className="text-[15px] font-medium" style={{ color: "var(--text-primary)" }}>
            {greeting.text}
          </span>
          <span className="text-[11px] flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
            <CalendarDays size={10} />
            {dateStr}
          </span>
        </div>
      </div>
    </div>
  );
}

/* 系统状态卡片 */
function SystemCards() {
  const [cpu, setCpu] = useState(0);
  const [mem, setMem] = useState(0);
  const [wifiName, setWifiName] = useState("未连接");
  const [drivePct, setDrivePct] = useState(0);

  useEffect(() => {
    const fetch = async () => {
      if (!isTauri()) return;
      try {
        const overview = await invoke<{
          cpu_usage: number;
          used_memory_gb: number;
          total_memory_gb: number;
          wifi_name: string;
          storage_total_gb: number;
          storage_available_gb: number;
        }>("get_system_overview");
        setCpu(overview.cpu_usage);
        setMem((overview.used_memory_gb / overview.total_memory_gb) * 100);
        setWifiName(overview.wifi_name ?? "未连接");
        setDrivePct(overview.storage_total_gb > 0
          ? ((overview.storage_total_gb - overview.storage_available_gb) / overview.storage_total_gb) * 100
          : 0);
      } catch { /* ignore */ }
    };
    fetch();
    const t = setInterval(fetch, 3000);
    return () => clearInterval(t);
  }, []);

  const cards = [
    { label: "CPU", value: `${cpu.toFixed(1)}%`, icon: Cpu, percent: cpu, token: "info" },
    { label: "内存", value: `${mem.toFixed(1)}%`, icon: MemoryStick, percent: mem, token: "success" },
    { label: "网络", value: wifiName, icon: Wifi, percent: 0, token: "brand", isText: true },
    { label: "存储", value: `${drivePct.toFixed(0)}%`, icon: HardDrive, percent: drivePct, token: "warning" },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {cards.map((c) => (
        <div key={c.label} className="p-3 rounded-xl border border-border-subtle bg-bg-card shadow-sm transition-all hover:-translate-y-0.5">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `oklch(var(--${c.token}-500) / 0.1)` }}>
              <c.icon size={14} style={{ color: `oklch(var(--${c.token}-500))` }} />
            </div>
            <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>{c.label}</span>
          </div>
          <div className="text-[16px] font-semibold mb-1.5" style={{ color: "var(--text-primary)" }}>{c.value}</div>
          {!c.isText && (
            <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: "var(--border-subtle)" }}>
              <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(c.percent, 100)}%`, background: `oklch(var(--${c.token}-500))` }} />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/* 快捷入口 */
function QuickEntries() {
  const { setModule } = useNavigationStore();

  const entries = [
    { id: "vault", label: "知识库", icon: FileText, token: "brand", desc: "12 个文件" },
    { id: "agent", label: "智能 Agent", icon: Bot, token: "success", desc: "3 个任务" },
    { id: "project", label: "项目总控", icon: FolderKanban, token: "warning", desc: "1 个运行中" },
    { id: "widget", label: "创意工坊", icon: Wrench, token: "danger", desc: "8 个工具" },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {entries.map((e) => (
        <button
          key={e.id}
          onClick={() => setModule(e.id as any)}
          className="flex items-center gap-3 p-3 rounded-xl border border-border-subtle bg-bg-card shadow-sm text-left transition-all hover:-translate-y-0.5 hover:shadow-md group"
        >
          <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-transform group-hover:scale-110" style={{ background: `oklch(var(--${e.token}-500) / 0.1)` }}>
            <e.icon size={18} style={{ color: `oklch(var(--${e.token}-500))` }} />
          </div>
          <div className="min-w-0">
            <div className="text-[13px] font-medium" style={{ color: "var(--text-primary)" }}>{e.label}</div>
            <div className="text-[10px]" style={{ color: "var(--text-muted)" }}>{e.desc}</div>
          </div>
          <ArrowUpRight size={14} className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity shrink-0" style={{ color: "var(--text-muted)" }} />
        </button>
      ))}
    </div>
  );
}

/* 最近动态 */
function RecentActivity() {
  const { downloads } = useTaskStore();

  const activities = [
    { icon: CheckCircle2, token: "success", text: "文档助手完成了需求总结", time: "10 分钟前" },
    { icon: Activity, token: "info", text: "飞云工作台项目运行中", time: "2 小时前" },
    ...(downloads.length > 0 ? [{ icon: Download, token: "warning", text: `正在下载 ${downloads[downloads.length - 1].name}`, time: "刚刚" }] : []),
  ];

  return (
    <div className="p-4 rounded-xl border border-border-subtle bg-bg-card shadow-sm">
      <div className="text-[12px] font-medium mb-3" style={{ color: "var(--text-muted)" }}>最近动态</div>
      <div className="space-y-2.5">
        {activities.map((a, i) => (
          <div key={i} className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0" style={{ background: `oklch(var(--${a.token}-500) / 0.1)` }}>
              <a.icon size={12} style={{ color: `oklch(var(--${a.token}-500))` }} />
            </div>
            <span className="text-[12px] flex-1 truncate" style={{ color: "var(--text-secondary)" }}>{a.text}</span>
            <span className="text-[10px] shrink-0" style={{ color: "var(--text-muted)" }}>{a.time}</span>
          </div>
        ))}
        {activities.length === 0 && (
          <div className="text-[12px] text-center py-2" style={{ color: "var(--text-muted)" }}>暂无动态</div>
        )}
      </div>
    </div>
  );
}

export function PulsePage({ aiOpen, onToggleAi }: PulsePageProps) {
  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-auto p-5">
        <div className="max-w-5xl mx-auto h-full flex flex-col gap-4">
          {/* 顶部问候栏 */}
          <GreetingBar />

          {/* 系统状态 */}
          <SystemCards />

          {/* 快捷入口 */}
          <QuickEntries />

          {/* 下半部分：待办 + 动态 + 时钟 */}
          <div className="flex gap-4 flex-1 min-h-0">
            {/* 左侧：待办任务 */}
            <div className="flex-1 min-w-0 flex flex-col">
              <TodoList />
            </div>

            {/* 右侧：动态 + 时钟 */}
            <div className="w-72 shrink-0 flex flex-col gap-3">
              <RecentActivity />
              <div className="flex flex-col items-end justify-start pt-2">
                <Clock />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 底部：AI 浮动按钮 */}
      <div className="shrink-0 py-4 flex justify-end px-5 relative">
        <button
          onClick={onToggleAi}
          className="absolute -top-14 right-5 w-12 h-12 flex items-center justify-center rounded-full shadow-lg transition-all duration-200 z-20"
          style={{
            background: aiOpen ? "var(--color-primary)" : "var(--surface-solid)",
            color: aiOpen ? "var(--color-text-inverse)" : "var(--color-primary)",
            border: "1px solid var(--border-subtle)",
          }}
          title="AI 助手"
        >
          <Bot size={24} />
        </button>
      </div>
    </div>
  );
}
