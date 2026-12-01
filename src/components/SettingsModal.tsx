import { useState, useEffect, useRef } from "react";
import { X, Monitor, Database, Trash2, Check, ChevronDown, FolderOpen } from "lucide-react";
import { useSettingStore, commonFonts, fontSizeList } from "@/store/useSettingStore";
import { isTauri } from "@/lib/env";
import { invoke } from "@tauri-apps/api/core";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

type SettingTab = "general" | "storage";

export function SettingsModal({ open, onClose }: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingTab>("general");
  const store = useSettingStore();
  const [storageUsed, setStorageUsed] = useState(0);
  const [clearResult, setClearResult] = useState<string | null>(null);
  const [fontDropdownOpen, setFontDropdownOpen] = useState(false);
  const [sizeDropdownOpen, setSizeDropdownOpen] = useState(false);
  const [customFont, setCustomFont] = useState("");
  const fontRef = useRef<HTMLDivElement>(null);
  const sizeRef = useRef<HTMLDivElement>(null);

  // 获取应用安装路径
  useEffect(() => {
    if (!open) return;
    if (isTauri() && !store.installPath) {
      invoke<string>("get_app_dir").then((dir) => {
        store.setInstallPath(dir);
        if (!store.downloadPath) {
          store.setDownloadPath(`${dir}\\Download`);
        }
      }).catch(() => {
        const defaultPath = "C:\\Program Files\\feiyunDesk";
        store.setInstallPath(defaultPath);
        if (!store.downloadPath) {
          store.setDownloadPath(`${defaultPath}\\Download`);
        }
      });
    }
    let used = 0;
    for (const key in localStorage) {
      const item = localStorage.getItem(key);
      if (item) used += item.length * 2;
    }
    setStorageUsed(used);
    setClearResult(null);
  }, [open]);

  // 点击外部关闭下拉
  useEffect(() => {
    const handle = (e: MouseEvent) => {
      if (fontRef.current && !fontRef.current.contains(e.target as Node)) setFontDropdownOpen(false);
      if (sizeRef.current && !sizeRef.current.contains(e.target as Node)) setSizeDropdownOpen(false);
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  const handleClear = () => {
    const result = store.clearDownloads();
    setClearResult(`已清理 ${result}`);
    setTimeout(() => setClearResult(null), 3000);
    let used = 0;
    for (const key in localStorage) {
      const item = localStorage.getItem(key);
      if (item) used += item.length * 2;
    }
    setStorageUsed(used);
  };

  const handleSelectInstallPath = async () => {
    if (isTauri()) {
      try {
        const selected = await invoke<string | null>("select_folder", { defaultPath: store.installPath || undefined });
        if (selected) store.setInstallPath(selected);
      } catch {
        const input = prompt("请输入应用安装路径：", store.installPath || "");
        if (input !== null) store.setInstallPath(input);
      }
    } else {
      const input = prompt("请输入应用安装路径：", store.installPath || "");
      if (input !== null) store.setInstallPath(input);
    }
  };

  const handleSelectDownloadPath = async () => {
    if (isTauri()) {
      try {
        const selected = await invoke<string | null>("select_folder", { defaultPath: store.downloadPath || undefined });
        if (selected) store.setDownloadPath(selected);
      } catch {
        const input = prompt("请输入下载路径：", store.downloadPath || "");
        if (input !== null) store.setDownloadPath(input);
      }
    } else {
      const input = prompt("请输入下载路径：", store.downloadPath || "");
      if (input !== null) store.setDownloadPath(input);
    }
  };

  if (!open) return null;

  const tabs: { id: SettingTab; label: string; icon: typeof Monitor }[] = [
    { id: "general", label: "通用设置", icon: Monitor },
    { id: "storage", label: "存储管理", icon: Database },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0" style={{ background: "oklch(0% 0 0 / 0.25)" }} />
      <div
        className="relative z-10 w-[720px] max-w-[94vw] h-[560px] max-h-[90vh] flex overflow-hidden glass-modal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 左侧菜单 */}
        <div
          className="w-48 shrink-0 border-r flex flex-col py-4"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className="flex items-center gap-2.5 px-4 py-2.5 mx-2 rounded text-[13px] transition-colors text-left"
                style={{
                  color: isActive ? "var(--color-primary)" : "var(--text-secondary)",
                  background: isActive ? "var(--surface-overlay)" : "transparent",
                }}
              >
                <Icon size={16} />
                <span className={isActive ? "font-medium" : ""}>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* 右侧内容 */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <div
            className="flex items-center justify-between px-5 py-3 border-b shrink-0"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <span className="text-[14px] font-medium" style={{ color: "var(--text-primary)" }}>
              {tabs.find((t) => t.id === activeTab)?.label}
            </span>
            <button
              onClick={onClose}
              className="w-7 h-7 flex items-center justify-center rounded text-text-secondary hover:text-text-primary hover:bg-surface-overlay transition-all duration-150"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5">
            {activeTab === "general" && (
              <div className="space-y-7">
                {/* 字体 */}
                <div className="space-y-2.5">
                  <label className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>
                    字体
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1" ref={fontRef}>
                      <button
                        onClick={() => setFontDropdownOpen(!fontDropdownOpen)}
                        className="w-full flex items-center justify-between px-3 py-2 rounded text-[13px] border bg-transparent outline-none"
                        style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
                      >
                        <span>{store.fontFamily}</span>
                        <ChevronDown size={14} style={{ color: "var(--text-muted)" }} />
                      </button>
                      {fontDropdownOpen && (
                        <div
                          className="absolute z-50 w-full mt-1 max-h-56 overflow-y-auto rounded border py-1"
                          style={{ background: "var(--surface-solid)", borderColor: "var(--border-subtle)", boxShadow: "var(--shadow-float)" }}
                        >
                          {commonFonts.map((f) => (
                            <button
                              key={f}
                              onClick={() => { store.setFontFamily(f); setFontDropdownOpen(false); }}
                              className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-left transition-colors hover:bg-surface-overlay"
                              style={{ color: store.fontFamily === f ? "var(--color-primary)" : "var(--text-secondary)" }}
                            >
                              {store.fontFamily === f && <Check size={12} style={{ color: "var(--color-primary)" }} />}
                              <span style={{ fontFamily: f === "系统默认" ? undefined : `"${f}", sans-serif` }}>{f}</span>
                            </button>
                          ))}
                          <div className="px-3 py-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                            <div className="text-[11px] mb-1" style={{ color: "var(--text-muted)" }}>自定义字体</div>
                            <div className="flex gap-1">
                              <input
                                value={customFont}
                                onChange={(e) => setCustomFont(e.target.value)}
                                placeholder="输入字体名..."
                                className="flex-1 px-2 py-1 rounded text-[12px] border bg-transparent outline-none"
                                style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" && customFont.trim()) {
                                    store.setFontFamily(customFont.trim());
                                    setCustomFont("");
                                    setFontDropdownOpen(false);
                                  }
                                }}
                              />
                              <button
                                onClick={() => {
                                  if (customFont.trim()) {
                                    store.setFontFamily(customFont.trim());
                                    setCustomFont("");
                                    setFontDropdownOpen(false);
                                  }
                                }}
                                className="px-2 py-1 rounded text-[11px] text-white"
                                style={{ background: "var(--color-primary)" }}
                              >
                                确定
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* 字号 */}
                <div className="space-y-2.5">
                  <label className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>
                    字号 ({store.fontSize}px)
                  </label>
                  <div className="relative" ref={sizeRef}>
                    <button
                      onClick={() => setSizeDropdownOpen(!sizeDropdownOpen)}
                      className="w-32 flex items-center justify-between px-3 py-2 rounded text-[13px] border bg-transparent outline-none"
                      style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
                    >
                      <span>{store.fontSize}px</span>
                      <ChevronDown size={14} style={{ color: "var(--text-muted)" }} />
                    </button>
                    {sizeDropdownOpen && (
                      <div
                        className="absolute z-50 w-32 mt-1 max-h-56 overflow-y-auto rounded border py-1"
                        style={{ background: "var(--surface-solid)", borderColor: "var(--border-subtle)", boxShadow: "var(--shadow-float)" }}
                      >
                        {fontSizeList.map((s) => (
                          <button
                            key={s}
                            onClick={() => { store.setFontSize(s); setSizeDropdownOpen(false); }}
                            className="w-full flex items-center gap-2 px-3 py-1.5 text-[13px] text-left transition-colors hover:bg-surface-overlay"
                            style={{ color: store.fontSize === s ? "var(--color-primary)" : "var(--text-secondary)" }}
                          >
                            {store.fontSize === s && <Check size={12} style={{ color: "var(--color-primary)" }} />}
                            {s}px
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* 间距 */}
                <div className="space-y-2.5">
                  <label className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>
                    间距
                  </label>
                  <div className="flex gap-2">
                    {[
                      { value: "compact" as const, label: "紧凑" },
                      { value: "default" as const, label: "默认" },
                      { value: "loose" as const, label: "宽松" },
                    ].map((s) => (
                      <button
                        key={s.value}
                        onClick={() => store.setSpacing(s.value)}
                        className="px-3 py-1.5 rounded text-[13px] transition-all border flex items-center gap-1.5"
                        style={{
                          color: store.spacing === s.value ? "#fff" : "var(--text-secondary)",
                          background: store.spacing === s.value ? "var(--color-primary)" : "var(--surface-overlay)",
                          borderColor: store.spacing === s.value ? "var(--color-primary)" : "var(--border-subtle)",
                        }}
                      >
                        {store.spacing === s.value && <Check size={12} />}
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 预览 */}
                <div className="space-y-2.5">
                  <label className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>
                    预览
                  </label>
                  <div
                    className="p-4 rounded border"
                    style={{ borderColor: "var(--border-subtle)", background: "var(--surface-overlay)" }}
                  >
                    <p style={{ fontFamily: `var(--font-sans)`, fontSize: `${store.fontSize}px`, color: "var(--text-primary)" }}>
                      飞云工作台 — 让效率如飞云般自由流动
                    </p>
                    <p className="mt-2" style={{ fontFamily: `var(--font-sans)`, fontSize: `${store.fontSize}px`, color: "var(--text-secondary)" }}>
                      The quick brown fox jumps over the lazy dog. 1234567890
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "storage" && (
              <div className="space-y-6">
                {/* 应用安装路径 */}
                <div className="space-y-2.5">
                  <label className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>
                    应用安装路径
                  </label>
                  <div className="flex items-center gap-2">
                    <div
                      className="flex-1 flex items-center gap-2 px-3 py-2 rounded border bg-transparent"
                      style={{ borderColor: "var(--border-subtle)" }}
                    >
                      <FolderOpen size={14} style={{ color: "var(--text-muted)", flexShrink: 0 }} />
                      <span className="text-[13px] truncate" style={{ color: "var(--text-secondary)" }}>
                        {store.installPath || "未设置"}
                      </span>
                    </div>
                    <button
                      onClick={handleSelectInstallPath}
                      className="px-3 py-2 rounded text-[13px] border transition-colors hover:opacity-90 shrink-0"
                      style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
                    >
                      更改
                    </button>
                  </div>
                  <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                    存储空间统计基于此路径
                  </p>
                </div>

                {/* 下载路径 */}
                <div className="space-y-2.5">
                  <label className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>
                    下载路径
                  </label>
                  <div className="flex items-center gap-2">
                    <div
                      className="flex-1 flex items-center gap-2 px-3 py-2 rounded border bg-transparent"
                      style={{ borderColor: "var(--border-subtle)" }}
                    >
                      <FolderOpen size={14} style={{ color: "var(--text-muted)", flexShrink: 0 }} />
                      <span className="text-[13px] truncate" style={{ color: "var(--text-secondary)" }}>
                        {store.downloadPath || "未设置"}
                      </span>
                    </div>
                    <button
                      onClick={handleSelectDownloadPath}
                      className="px-3 py-2 rounded text-[13px] border transition-colors hover:opacity-90 shrink-0"
                      style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
                    >
                      更改
                    </button>
                  </div>
                  <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                    应用市场下载的文件将保存到此目录
                  </p>
                </div>

                {/* 存储空间 */}
                <div className="space-y-2.5">
                  <label className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>
                    存储空间
                  </label>
                  <div
                    className="p-3 rounded border space-y-2"
                    style={{ borderColor: "var(--border-subtle)", background: "var(--surface-overlay)" }}
                  >
                    <div
                      className="flex items-center justify-between text-[13px]"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      <span>已用空间</span>
                      <span>{(storageUsed / 1024 / 1024).toFixed(2)} MB</span>
                    </div>
                    <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: "var(--border-subtle)" }}>
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.min((storageUsed / (100 * 1024 * 1024)) * 100, 100)}%`,
                          background: "var(--color-primary)",
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* 清理存储 */}
                <div className="space-y-2.5">
                  <label className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>
                    清理下载缓存
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={handleClear}
                      className="px-4 py-2 rounded text-[13px] font-medium text-white transition-all hover:opacity-90 active:scale-[0.97] flex items-center gap-1.5"
                      style={{ background: "var(--color-primary)" }}
                    >
                      <Trash2 size={14} />
                      立即清理
                    </button>
                    {clearResult && (
                      <span className="text-[12px]" style={{ color: "var(--color-primary)" }}>
                        {clearResult}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                    清理后，应用市场中已下载的应用可重新安装
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
