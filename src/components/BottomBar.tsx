import { useState, useEffect, useCallback, useRef } from "react";
import {
  Wifi, WifiOff, HardDrive, Sun, Moon, X,
  ArrowUp, ArrowDown, ChevronLeft, ChevronRight, MemoryStick,
  MoreVertical, Info, RotateCcw, ExternalLink, Settings,
} from "lucide-react";
import { SettingsModal } from "./SettingsModal";
import { useThemeStore } from "@/store/useThemeStore";
import { useTaskStore } from "@/store/useTaskStore";
import { isTauri } from "@/lib/env";
import { invoke } from "@tauri-apps/api/core";

/* ============ 类型 ============ */
interface DriveInfo { letter: string; name: string; total_gb: number; used_gb: number; free_gb: number; }
interface NetworkInterfaceInfo { name: string; mac_address: string; is_up: boolean; rx_bytes: number; tx_bytes: number; }
interface GpuInfo { name: string; memory_mb: number; }
interface SystemOverview {
  os_name: string; os_short: string; os_version: string; kernel_version: string;
  cpu_brand: string; cpu_usage: number; cpu_core_count: number; cpu_freq_mhz: number; cpu_temperature: number;
  gpu_name: string; gpu_usage: number;
  total_memory_gb: number; used_memory_gb: number; available_memory_gb: number;
  drives: DriveInfo[]; network_interfaces: NetworkInterfaceInfo[];
  storage_total_gb: number; storage_available_gb: number;
  gpu_list: GpuInfo[];
  ipv4_address: string;
  mac_address: string;
}
interface NetworkDetails {
  interfaces: NetworkInterfaceInfo[];
  upload_speed_mbps: number;
  download_speed_mbps: number;
  wifi_name: string;
}
interface CpuDetails { brand: string; global_usage: number; core_count: number; physical_core_count: number; frequency_mhz: number; temperature: number; per_core_usages: number[]; }
interface GpuDetails { name: string; usage: number; memory_total_mb: number; memory_used_mb: number; driver_version: string; }
interface AppInfo { name_cn: string; name_en: string; version: string; arch: string; }

/* ============ 辅助 ============ */
function getDriveBarColor(freeGB: number, totalGB: number): string {
  const p = (freeGB / totalGB) * 100;
  if (p < 5) return "oklch(var(--danger-500))";
  if (p < 10) return "oklch(var(--warning-500))";
  return "var(--color-primary)";
}
function getMemoryBarColor(usedPercent: number): string {
  if (usedPercent > 90) return "oklch(var(--danger-500))";
  if (usedPercent > 80) return "oklch(var(--warning-500))";
  return "var(--color-primary)";
}
function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}
function formatSpeed(mbps: number): string {
  if (mbps < 0.01) return "0 KB/s";
  if (mbps < 1) return `${(mbps * 1024).toFixed(0)} KB/s`;
  return `${mbps.toFixed(1)} MB/s`;
}

/* ============ 小组件 ============ */
function Tooltip({ content, children }: { content: React.ReactNode; children: React.ReactNode }) {
  const [show, setShow] = useState(false);
  return (
    <div className="flex items-center">
      <div className="relative" onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
        {children}
        {show && (
          <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 px-3 py-1.5 text-[11px] whitespace-nowrap z-50 toast-enter pointer-events-none tooltip-inner">
            {content}
          </div>
        )}
      </div>
    </div>
  );
}
function OsBadge({ osShort }: { osShort: string }) {
  const isWin = osShort === "Win";
  return (
    <span className="inline-flex items-center justify-center text-[10px] font-bold text-white rounded"
      style={{ width: 28, height: 20, background: isWin ? "oklch(var(--info-500))" : "oklch(var(--brand-500))", letterSpacing: "0.02em" }}>
      {osShort}
    </span>
  );
}
function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0" style={{ background: "oklch(0% 0 0 / 0.25)" }} />
      <div className="relative z-10 w-[600px] max-w-[92vw] flex flex-col glass-modal"
        style={{ maxHeight: "85vh" }}
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-3 border-b" style={{ borderColor: "var(--border-subtle)" }}>
          <span className="text-[14px] font-medium" style={{ color: "var(--text-primary)" }}>{title}</span>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded text-text-secondary hover:text-text-primary hover:bg-surface-overlay transition-all duration-150"><X size={16} /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}
function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-1">
      <span className="text-[12px]" style={{ color: "var(--text-muted)" }}>{label}</span>
      <span className="text-[13px] font-medium" style={{ color: "var(--text-secondary)" }}>{value}</span>
    </div>
  );
}
function ProgressBar({ percent, color }: { percent: number; color: string }) {
  return (
    <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: "var(--border-subtle)" }}>
      <div className="h-full rounded-full transition-all duration-300" style={{ width: `${Math.min(percent, 100)}%`, background: color }} />
    </div>
  );
}

/* ============ 磁盘步进器（平滑过渡） ============ */
function DriveStepper({ drives, onOpenDrive }: { drives: DriveInfo[]; onOpenDrive: (letter: string) => void }) {
  const [page, setPage] = useState(0);
  const pageSize = 2;
  const maxPage = Math.max(0, drives.length - pageSize);
  const itemWidth = 130;
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (page > maxPage) setPage(maxPage);
  }, [drives.length, maxPage, page]);

  /* 原生滚轮事件 —— 支持 preventDefault */
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (e.deltaY > 0) {
        setPage((p) => Math.min(maxPage, p + 1));
      } else {
        setPage((p) => Math.max(0, p - 1));
      }
    };
    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [maxPage]);

  return (
    <div ref={containerRef} className="flex items-center gap-2">
      {page > 0 && (
        <button onClick={() => setPage((p) => Math.max(0, p - 1))}
          className="w-5 h-5 flex items-center justify-center rounded text-text-secondary hover:text-text-primary transition-colors shrink-0">
          <ChevronLeft size={14} />
        </button>
      )}
      <div className="overflow-hidden" style={{ width: itemWidth * pageSize }}>
        <div className="flex items-center"
          style={{
            transform: `translateX(-${page * itemWidth}px)`,
            transition: "transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)",
          }}>
          {drives.map((drive) => {
            const percent = drive.total_gb > 0 ? Math.round((drive.used_gb / drive.total_gb) * 100) : 0;
            const barColor = getDriveBarColor(drive.free_gb, drive.total_gb);
            return (
              <button key={drive.letter} onClick={() => onOpenDrive(drive.letter)}
                style={{ width: itemWidth, flexShrink: 0 }}
                className="flex items-center gap-1.5 text-text-secondary hover:text-text-primary transition-colors duration-150 active:scale-95 shrink-0"
                title={`打开 ${drive.letter}: 盘（剩余 ${drive.free_gb.toFixed(1)}G / 总计 ${drive.total_gb.toFixed(1)}G）`}>
                <HardDrive size={12} />
                <span className="text-[11px] font-mono">{drive.letter}:</span>
                <span className="text-[11px] font-mono text-text-secondary">{drive.used_gb.toFixed(0)}G/{drive.total_gb.toFixed(0)}G</span>
                <div className="mini-bar w-10"><div className="mini-bar-fill" style={{ width: `${percent}%`, background: barColor }} /></div>
              </button>
            );
          })}
        </div>
      </div>
      {page < maxPage && (
        <button onClick={() => setPage((p) => Math.min(maxPage, p + 1))}
          className="w-5 h-5 flex items-center justify-center rounded text-text-secondary hover:text-text-primary transition-colors shrink-0">
          <ChevronRight size={14} />
        </button>
      )}
    </div>
  );
}

/* ============ 主组件 ============ */
export function BottomBar() {
  const { colorScheme, toggleColorScheme } = useThemeStore();
  const { uploads, downloads, removeUpload, removeDownload, clearUploads, clearDownloads } = useTaskStore();
  const [compact, setCompact] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [systemData, setSystemData] = useState<SystemOverview | null>(null);
  const [netSpeed, setNetSpeed] = useState<NetworkDetails | null>(null);
  const [cpuDetails, setCpuDetails] = useState<CpuDetails | null>(null);
  const [gpuDetails, setGpuDetails] = useState<GpuDetails | null>(null);
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null);
  const [modalType, setModalType] = useState<"system" | "cpu" | "gpu" | "about" | "upload" | "download" | null>(null);

  /* 响应式 */
  useEffect(() => {
    if (!barRef.current) return;
    const observer = new ResizeObserver((entries) => { setCompact(entries[0].contentRect.width < 780); });
    observer.observe(barRef.current);
    return () => observer.disconnect();
  }, []);

  /* 点击外部关闭菜单 */
  useEffect(() => {
    if (!menuOpen) return;
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('[data-bottom-menu]')) return;
      setMenuOpen(false);
    };
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [menuOpen]);

  /* 点击外部关闭上传/下载弹窗 */
  useEffect(() => {
    if (modalType !== "upload" && modalType !== "download") return;
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('[data-task-popup]')) return;
      setModalType(null);
    };
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [modalType]);

  /* 监听托盘菜单设置事件 */
  useEffect(() => {
    if (!isTauri()) return;
    let unlisten: (() => void) | undefined;
    import("@tauri-apps/api/event").then(({ listen }) => {
      listen("open-settings", () => {
        setSettingsOpen(true);
      }).then((fn) => { unlisten = fn; });
    });
    return () => { unlisten?.(); };
  }, []);

  /* 系统数据 */
  const fetchSystemData = useCallback(async () => {
    if (!isTauri()) return;
    try { setSystemData(await invoke<SystemOverview>("get_system_overview")); } catch (e) { console.error("获取系统信息失败:", e); }
  }, []);
  useEffect(() => { fetchSystemData(); const timer = setInterval(fetchSystemData, 2000); return () => clearInterval(timer); }, [fetchSystemData]);

  /* 网络速率 */
  const fetchNetSpeed = useCallback(async () => {
    if (!isTauri()) return;
    try { setNetSpeed(await invoke<NetworkDetails>("get_network_details")); } catch (e) { console.error("获取网络速率失败:", e); }
  }, []);
  useEffect(() => { fetchNetSpeed(); const timer = setInterval(fetchNetSpeed, 2000); return () => clearInterval(timer); }, [fetchNetSpeed]);

  /* 弹窗数据 */
  const openModal = async (type: typeof modalType) => {
    setModalType(type);
    if (!isTauri()) return;
    try {
      if (type === "cpu") setCpuDetails(await invoke<CpuDetails>("get_cpu_details"));
      else if (type === "gpu") setGpuDetails(await invoke<GpuDetails>("get_gpu_details"));
      else if (type === "about") setAppInfo(await invoke<AppInfo>("get_app_info"));
    } catch (e) { console.error("获取详情失败:", e); }
  };

  const handleOpenDrive = async (letter: string) => {
    if (!isTauri()) return;
    try { await invoke("open_drive", { letter }); } catch (e) { console.error("打开盘符失败:", e); }
  };

  const handleOpenStorage = async () => {
    if (!isTauri()) return;
    try { await invoke("open_storage"); } catch (e) { console.error("打开此电脑失败:", e); }
  };

  const handleOpenQQ = async () => {
    if (!isTauri()) return;
    try { await invoke("open_qq", { qq: "1225574300" }); } catch (e) { console.error("打开QQ失败:", e); }
  };

  const CurrentSchemeIcon = colorScheme === "light" ? Sun : Moon;
  const drives = systemData?.drives ?? [];
  const osShort = systemData?.os_short ?? "Win";
  const memPct = systemData && systemData.total_memory_gb > 0 ? (systemData.used_memory_gb / systemData.total_memory_gb) * 100 : 0;
  const memColor = getMemoryBarColor(memPct);
  const upSpeed = formatSpeed(netSpeed?.upload_speed_mbps ?? 0);
  const downSpeed = formatSpeed(netSpeed?.download_speed_mbps ?? 0);
  const wifiName = netSpeed?.wifi_name ?? "未连接";

  const menuItems = [
    {
      label: "刷新",
      icon: RotateCcw,
      action: () => { setMenuOpen(false); fetchSystemData(); fetchNetSpeed(); },
    },
    {
      label: "系统设置",
      icon: Settings,
      action: () => { setMenuOpen(false); setSettingsOpen(true); },
    },
    {
      label: "检查更新",
      icon: Info,
      action: () => { setMenuOpen(false); alert("当前已是最新版本 (v0.1.0)"); },
    },
    {
      label: "关于我们",
      icon: Info,
      action: () => { setMenuOpen(false); openModal("about"); },
    },
  ];

  return (
    <div ref={barRef} data-tauri-drag-region className="shrink-0 border-t border-border-subtle px-3 relative" style={{ background: "var(--surface-elevated)" }}>
      <div className="flex items-center justify-between h-8 min-w-0">

        {/* ========== 第一部分：系统标识 + 内存 ========== */}
        <div className="flex items-center gap-3 min-w-0">
          {/* Win/Mac 标签 —— 点击展开系统详情 */}
          <button
            onClick={() => openModal("system")}
            className="shrink-0 active:scale-95 transition-transform"
            title="查看系统详情"
          >
            <OsBadge osShort={osShort} />
          </button>
          <div className="w-px h-3 shrink-0" style={{ background: "var(--border-subtle)" }} />
          {/* 内存 —— 纯展示 */}
          {compact ? (
            <Tooltip content={`内存: ${systemData?.used_memory_gb.toFixed(1)}G / ${systemData?.total_memory_gb.toFixed(1)}G (${memPct.toFixed(1)}%)`}>
              <div className="flex items-center text-text-secondary shrink-0">
                <MemoryStick size={13} />
              </div>
            </Tooltip>
          ) : (
            <div className="flex items-center gap-1.5 text-text-secondary shrink-0" title="系统内存">
              <MemoryStick size={12} />
              <span className="text-[11px] text-text-secondary font-mono">{systemData?.used_memory_gb.toFixed(1)}G/{systemData?.total_memory_gb.toFixed(1)}G</span>
              <div className="mini-bar w-14"><div className="mini-bar-fill" style={{ width: `${Math.min(memPct, 100)}%`, background: memColor }} /></div>
            </div>
          )}
        </div>

        {/* ========== 第二部分：网络 + 上传下载速率 ========== */}
        <div className="flex items-center gap-3 min-w-0">
          {/* 网络状态 —— 不可点击，tooltip只显示WiFi名称 */}
          <Tooltip content={wifiName}>
            <div className="flex items-center gap-1 text-text-secondary shrink-0">
              {wifiName !== "未连接" ? <Wifi size={12} /> : <WifiOff size={12} />}
              {!compact && <span className="text-[11px]">{wifiName !== "未连接" ? "已连接" : "未连接"}</span>}
            </div>
          </Tooltip>
          <div className="w-px h-3 shrink-0" style={{ background: "var(--border-subtle)" }} />
          {/* 上传速率 */}
          <div className="relative">
            <button onClick={(e) => { e.stopPropagation(); setModalType(modalType === "upload" ? null : "upload"); }} className="flex items-center gap-1 text-text-secondary hover:text-text-primary transition-colors duration-150 active:scale-95 shrink-0" title="上传任务">
              <ArrowUp size={11} />
              <span className="text-[11px] font-mono text-text-secondary">{upSpeed}</span>
            </button>
            {modalType === "upload" && (
              <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-80 z-50 glass-modal" data-task-popup
                style={{ boxShadow: "var(--shadow-float)" }}>
                <div className="flex items-center justify-between px-3 py-2 border-b" style={{ borderColor: "var(--border-subtle)" }}>
                  <span className="text-[12px] font-medium" style={{ color: "var(--text-primary)" }}>上传任务 ({uploads.length})</span>
                  <div className="flex items-center gap-1">
                    {uploads.length > 0 && (
                      <button onClick={() => clearUploads()} className="text-[10px] px-1.5 py-0.5 rounded transition-colors hover:bg-surface-overlay" style={{ color: "var(--text-muted)" }}>
                        清空
                      </button>
                    )}
                    <button onClick={() => setModalType(null)} className="text-text-secondary hover:text-text-primary p-0.5"><X size={12} /></button>
                  </div>
                </div>
                <div className="p-3 max-h-72 overflow-y-auto">
                  {uploads.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 gap-2">
                      <ArrowUp size={24} style={{ color: "var(--text-muted)" }} />
                      <span className="text-[12px]" style={{ color: "var(--text-muted)" }}>暂无上传事项</span>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {uploads.map((task) => (
                        <div key={task.id} className="text-[11px] p-2.5 rounded space-y-1.5 relative group" style={{ background: "oklch(from var(--surface-overlay) l c h / 0.5)", color: "var(--text-secondary)" }}>
                          <div className="flex items-center justify-between">
                            <span className="font-medium truncate pr-4">{task.name}</span>
                            <button
                              onClick={() => removeUpload(task.id)}
                              className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded hover:bg-surface-overlay"
                              style={{ color: "var(--text-muted)" }}
                              title="删除记录"
                            >
                              <X size={10} />
                            </button>
                          </div>
                          <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: "var(--border-subtle)" }}>
                            <div className="h-full rounded-full transition-all duration-300" style={{ width: `${task.progress}%`, background: task.status === "error" ? "oklch(55% 0.18 25)" : "var(--color-accent)" }} />
                          </div>
                          <div className="flex items-center justify-between text-[10px]" style={{ color: "var(--text-muted)" }}>
                            <span>{formatBytes(task.size)} · {task.speed}</span>
                            <span className={task.status === "completed" ? "" : task.status === "error" ? "" : ""} style={{
                              color: task.status === "completed" ? "var(--color-primary)" : task.status === "error" ? "oklch(55% 0.18 25)" : "var(--text-muted)"
                            }}>
                              {task.status === "completed" ? "已完成" : task.status === "error" ? "失败" : "上传中"}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
          {/* 下载速率 */}
          <div className="relative">
            <button onClick={(e) => { e.stopPropagation(); setModalType(modalType === "download" ? null : "download"); }} className="flex items-center gap-1 text-text-secondary hover:text-text-primary transition-colors duration-150 active:scale-95 shrink-0" title="下载任务">
              <ArrowDown size={11} />
              <span className="text-[11px] font-mono text-text-secondary">{downSpeed}</span>
            </button>
            {modalType === "download" && (
              <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-80 z-50 glass-modal" data-task-popup
                style={{ boxShadow: "var(--shadow-float)" }}>
                <div className="flex items-center justify-between px-3 py-2 border-b" style={{ borderColor: "var(--border-subtle)" }}>
                  <span className="text-[12px] font-medium" style={{ color: "var(--text-primary)" }}>下载任务 ({downloads.length})</span>
                  <div className="flex items-center gap-1">
                    {downloads.length > 0 && (
                      <button onClick={() => clearDownloads()} className="text-[10px] px-1.5 py-0.5 rounded transition-colors hover:bg-surface-overlay" style={{ color: "var(--text-muted)" }}>
                        清空
                      </button>
                    )}
                    <button onClick={() => setModalType(null)} className="text-text-secondary hover:text-text-primary p-0.5"><X size={12} /></button>
                  </div>
                </div>
                <div className="p-3 max-h-72 overflow-y-auto">
                  {downloads.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 gap-2">
                      <ArrowDown size={24} style={{ color: "var(--text-muted)" }} />
                      <span className="text-[12px]" style={{ color: "var(--text-muted)" }}>暂无下载任务</span>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {downloads.map((task) => (
                        <div key={task.id} className="text-[11px] p-2.5 rounded space-y-1.5 relative group" style={{ background: "oklch(from var(--surface-overlay) l c h / 0.5)", color: "var(--text-secondary)" }}>
                          <div className="flex items-center justify-between">
                            <span className="font-medium truncate pr-4">{task.name}</span>
                            <button
                              onClick={() => removeDownload(task.id)}
                              className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded hover:bg-surface-overlay"
                              style={{ color: "var(--text-muted)" }}
                              title="删除记录"
                            >
                              <X size={10} />
                            </button>
                          </div>
                          <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: "var(--border-subtle)" }}>
                            <div className="h-full rounded-full transition-all duration-300" style={{ width: `${task.progress}%`, background: task.status === "error" ? "oklch(55% 0.18 25)" : "var(--color-primary)" }} />
                          </div>
                          <div className="flex items-center justify-between text-[10px]" style={{ color: "var(--text-muted)" }}>
                            <span>{formatBytes(task.size)} · {task.speed}</span>
                            <span style={{
                              color: task.status === "completed" ? "var(--color-primary)" : task.status === "error" ? "oklch(55% 0.18 25)" : "var(--text-muted)"
                            }}>
                              {task.status === "completed" ? "已完成" : task.status === "error" ? "失败" : "下载中"}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ========== 第三部分：磁盘步进 ========== */}
        <div className="flex items-center min-w-0">
          <DriveStepper drives={drives} onOpenDrive={handleOpenDrive} />
        </div>

        {/* ========== 第四部分：浅色/深色切换 / 更多 ========== */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-px h-3" style={{ background: "var(--border-subtle)" }} />
          <button
            onClick={toggleColorScheme}
            className="flex items-center text-text-secondary hover:text-text-primary transition-colors duration-150 active:scale-95"
            title={colorScheme === "light" ? "切换深色模式" : "切换浅色模式"}
          >
            <CurrentSchemeIcon size={14} />
          </button>
          <div className="relative" data-bottom-menu>
            <button
              onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
              className="flex items-center text-text-secondary hover:text-text-primary transition-colors duration-150 active:scale-95"
              title="更多"
              data-bottom-menu
            >
              <MoreVertical size={14} />
            </button>
            {menuOpen && (
              <div className="absolute right-0 bottom-full mb-2 py-1.5 w-44 z-50 glass-modal"
                onClick={(e) => e.stopPropagation()}
                data-bottom-menu>
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      onClick={item.action}
                      className="w-full flex items-center gap-2 px-3 py-2 text-[12px] text-text-secondary hover:text-text-primary hover:bg-surface-overlay transition-colors text-left"
                    >
                      <Icon size={14} />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ============ 弹窗 ============ */}
      {modalType === "system" && systemData && (
        <Modal title="系统信息" onClose={() => setModalType(null)}>
          <div className="space-y-4">
            {/* Win 版本 */}
            <InfoRow label="Win 版本" value={`${systemData.os_name} ${systemData.os_version}`} />
            {/* 处理器 */}
            <InfoRow label="处理器" value={systemData.cpu_brand} />
            {/* 总存储空间 */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[12px]" style={{ color: "var(--text-muted)" }}>总存储空间</span>
                <div className="flex items-center gap-2">
                  <span className="text-[12px] font-mono font-medium" style={{ color: "var(--text-secondary)" }}>
                    {systemData.storage_available_gb.toFixed(1)}G 可用 / {systemData.storage_total_gb.toFixed(1)}G 总计
                  </span>
                  <button
                    onClick={handleOpenStorage}
                    className="text-text-secondary hover:text-text-primary transition-colors"
                    title="打开此电脑"
                  >
                    <ExternalLink size={14} />
                  </button>
                </div>
              </div>
              <ProgressBar
                percent={systemData.storage_total_gb > 0 ? ((systemData.storage_total_gb - systemData.storage_available_gb) / systemData.storage_total_gb) * 100 : 0}
                color="var(--color-primary)"
              />
            </div>
            {/* RAM */}
            <InfoRow
              label="RAM"
              value={`${systemData.total_memory_gb.toFixed(2)} GB (${systemData.available_memory_gb.toFixed(2)} GB 可用)`}
            />
            {/* 显卡列表 */}
            <div className="space-y-1">
              {systemData.gpu_list.length > 0 ? (
                systemData.gpu_list.map((gpu, idx) => (
                  <div key={idx} className="flex items-center justify-between">
                    <span className="text-[12px]" style={{ color: "var(--text-muted)" }}>显卡：</span>
                    <span className="text-[13px] font-medium" style={{ color: "var(--text-secondary)" }}>
                      {gpu.name} ({gpu.memory_mb > 0 ? `${gpu.memory_mb} MB` : "共享内存"})
                    </span>
                  </div>
                ))
              ) : (
                <div className="flex items-center justify-between">
                  <span className="text-[12px]" style={{ color: "var(--text-muted)" }}>显卡：</span>
                  <span className="text-[13px] font-medium" style={{ color: "var(--text-secondary)" }}>{systemData.gpu_name}</span>
                </div>
              )}
            </div>
            {/* IPv4 */}
            <InfoRow label="IPv4 地址" value={systemData.ipv4_address} />
            {/* MAC */}
            <InfoRow label="物理地址 (MAC)" value={systemData.mac_address?.toUpperCase() ?? ""} />
            {/* CPU 占用 */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[12px]" style={{ color: "var(--text-muted)" }}>CPU 当前占用</span>
                <div className="flex items-center gap-2">
                  <span className="text-[12px] font-mono font-medium" style={{ color: "var(--text-secondary)" }}>{systemData.cpu_usage.toFixed(1)}%</span>
                  <button
                    onClick={() => openModal("cpu")}
                    className="text-text-secondary hover:text-text-primary transition-colors"
                    title="查看 CPU 详情"
                  >
                    <ExternalLink size={14} />
                  </button>
                </div>
              </div>
              <ProgressBar percent={systemData.cpu_usage} color="var(--color-primary)" />
            </div>
            {/* GPU 占用 */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[12px]" style={{ color: "var(--text-muted)" }}>GPU 当前占用</span>
                <div className="flex items-center gap-2">
                  <span className="text-[12px] font-mono font-medium" style={{ color: "var(--text-secondary)" }}>{systemData.gpu_usage.toFixed(1)}%</span>
                  <button
                    onClick={() => openModal("gpu")}
                    className="text-text-secondary hover:text-text-primary transition-colors"
                    title="查看 GPU 详情"
                  >
                    <ExternalLink size={14} />
                  </button>
                </div>
              </div>
              <ProgressBar percent={systemData.gpu_usage} color="var(--color-accent)" />
            </div>
          </div>
        </Modal>
      )}

      {modalType === "cpu" && (
        <Modal title="CPU 详情" onClose={() => setModalType("system")}>
          {cpuDetails ? (
            <div className="space-y-4">
              <InfoRow label="型号" value={cpuDetails.brand} />
              <InfoRow label="全局占用" value={`${cpuDetails.global_usage.toFixed(1)}%`} />
              <InfoRow label="逻辑核心" value={`${cpuDetails.core_count}`} />
              <InfoRow label="物理核心" value={`${cpuDetails.physical_core_count}`} />
              <InfoRow label="频率" value={`${(cpuDetails.frequency_mhz / 1000).toFixed(2)} GHz`} />
              <InfoRow label="温度" value={`${cpuDetails.temperature.toFixed(1)} °C`} />
              <div className="mt-4">
                <span className="text-[12px] font-medium" style={{ color: "var(--text-primary)" }}>各核心占用</span>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {cpuDetails.per_core_usages.map((usage, idx) => (
                    <div key={idx} className="flex flex-col items-center gap-1 p-2 rounded" style={{ background: "var(--surface-overlay)" }}>
                      <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>核心 {idx + 1}</span>
                      <span className="text-[12px] font-mono font-medium" style={{ color: "var(--text-secondary)" }}>{usage.toFixed(1)}%</span>
                      <div className="w-full h-1 rounded-full overflow-hidden" style={{ background: "var(--border-subtle)" }}>
                        <div className="h-full rounded-full" style={{ width: `${Math.min(usage, 100)}%`, background: "var(--color-primary)" }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-[13px] text-center py-8" style={{ color: "var(--text-muted)" }}>加载中...</div>
          )}
        </Modal>
      )}

      {modalType === "gpu" && (
        <Modal title="GPU 详情" onClose={() => setModalType("system")}>
          {gpuDetails ? (
            <div className="space-y-4">
              <InfoRow label="型号" value={gpuDetails.name} />
              <InfoRow label="占用率" value={`${gpuDetails.usage.toFixed(1)}%`} />
              <InfoRow label="显存" value={`${gpuDetails.memory_used_mb} MB / ${gpuDetails.memory_total_mb} MB`} />
              <InfoRow label="驱动版本" value={gpuDetails.driver_version || "未知"} />
            </div>
          ) : (
            <div className="text-[13px] text-center py-8" style={{ color: "var(--text-muted)" }}>加载中...</div>
          )}
        </Modal>
      )}

      {modalType === "about" && appInfo && (
        <Modal title="关于" onClose={() => setModalType(null)}>
          <div className="flex flex-col items-center gap-4 py-2">
            <div
              className="w-14 h-14 rounded-xl flex items-center justify-center text-xl font-bold text-white"
              style={{ background: "var(--color-primary)" }}
            >
              Fy
            </div>
            <div className="text-center space-y-1">
              <div className="text-[15px] font-medium" style={{ color: "var(--text-primary)" }}>
                {appInfo.name_cn}
              </div>
              <div className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
                {appInfo.name_en}
              </div>
            </div>
            <div className="w-full space-y-2">
              <InfoRow label="当前版本" value={`v${appInfo.version}`} />
              <InfoRow label="系统架构" value={appInfo.arch} />
            </div>
            <div className="w-full pt-3 border-t" style={{ borderColor: "var(--border-subtle)" }}>
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2 text-[12px]" style={{ color: "var(--text-muted)" }}>
                  <span>反馈邮箱：</span>
                  <a
                    href="mailto:sjwen97@gmail.com"
                    className="text-[13px] font-medium hover:underline"
                    style={{ color: "var(--color-primary)" }}
                  >
                    sjwen97@gmail.com
                  </a>
                </div>
                <button
                  onClick={handleOpenQQ}
                  className="flex items-center gap-2 px-3 py-2 rounded text-[13px] font-medium transition-all duration-150 hover:opacity-90 active:scale-[0.98] self-start"
                  style={{
                    background: "var(--surface-overlay)",
                    color: "var(--text-secondary)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <span className="font-bold text-[11px] px-1 rounded" style={{ background: "var(--color-primary)", color: "#fff" }}>QQ</span>
                  联系 QQ：1225574300
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
