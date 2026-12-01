import { useState, useEffect, useCallback } from "react";
import {
  Cpu,
  Code,
  Clock,
  Type,
  Calculator,
  Palette,
  X,
  Copy,
  Check,
  Globe,
  Monitor,
  MemoryStick,
  Wifi,
  KeyRound,
  Braces,
  RefreshCw,
} from "lucide-react";
import { isTauri } from "@/lib/env";
import { invoke } from "@tauri-apps/api/core";

interface WidgetMeta {
  id: string;
  name: string;
  description: string;
  icon: typeof Cpu;
  category: "dev" | "system" | "design" | "efficiency";
  accent: string;
  gradient: string;
  colSpan: number;
  rowSpan: number;
  rotate: number;
}

const widgets: WidgetMeta[] = [
  { id: "w1", name: "硬件监控", description: "实时 CPU / 内存 / 网络", icon: Cpu, category: "system", accent: "#22c55e", gradient: "linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)", colSpan: 2, rowSpan: 1, rotate: -1 },
  { id: "w6", name: "色值提取", description: "屏幕取色与转换", icon: Palette, category: "design", accent: "#ec4899", gradient: "linear-gradient(135deg, #fce7f3 0%, #fbcfe8 100%)", colSpan: 1, rowSpan: 2, rotate: 1 },
  { id: "w2", name: "代码片段", description: "常用代码收藏", icon: Code, category: "dev", accent: "#3b82f6", gradient: "linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%)", colSpan: 1, rowSpan: 1, rotate: -0.5 },
  { id: "w3", name: "时间转换", description: "时区 / 时间戳", icon: Clock, category: "efficiency", accent: "#f59e0b", gradient: "linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)", colSpan: 1, rowSpan: 1, rotate: 0.5 },
  { id: "w4", name: "正则工具", description: "正则测试与匹配", icon: Type, category: "dev", accent: "#8b5cf6", gradient: "linear-gradient(135deg, #ede9fe 0%, #ddd6fe 100%)", colSpan: 1, rowSpan: 1, rotate: -1 },
  { id: "w5", name: "编码转换", description: "Base64 / URL / Hex", icon: Calculator, category: "dev", accent: "#ef4444", gradient: "linear-gradient(135deg, #fee2e2 0%, #fecaca 100%)", colSpan: 1, rowSpan: 1, rotate: 1 },
  { id: "w7", name: "密码生成", description: "安全随机密码", icon: KeyRound, category: "efficiency", accent: "#06b6d4", gradient: "linear-gradient(135deg, #cffafe 0%, #a5f3fc 100%)", colSpan: 1, rowSpan: 1, rotate: -0.5 },
  { id: "w8", name: "JSON 美化", description: "格式化与验证", icon: Braces, category: "dev", accent: "#6366f1", gradient: "linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%)", colSpan: 2, rowSpan: 1, rotate: 0.5 },
];

const categories = [
  { id: "all", label: "全部" },
  { id: "dev", label: "开发" },
  { id: "system", label: "系统" },
  { id: "design", label: "设计" },
  { id: "efficiency", label: "效率" },
];

/* ============ 硬件监控弹窗 ============ */
function HardwareModal({ onClose }: { onClose: () => void }) {
  const [data, setData] = useState<{ cpu: number; mem: number; net: string } | null>(null);

  const fetch = useCallback(async () => {
    if (!isTauri()) return;
    try {
      const overview = await invoke<{
        cpu_usage: number;
        used_memory_gb: number;
        total_memory_gb: number;
        wifi_name: string;
      }>("get_system_overview");
      setData({
        cpu: overview.cpu_usage,
        mem: (overview.used_memory_gb / overview.total_memory_gb) * 100,
        net: overview.wifi_name ?? "未连接",
      });
    } catch { /* ignore */ }
  }, []);

  useEffect(() => { fetch(); const t = setInterval(fetch, 2000); return () => clearInterval(t); }, [fetch]);

  return (
    <WidgetModalShell title="硬件监控" onClose={onClose}>
      <div className="space-y-5">
        <MetricCard label="CPU 占用" value={`${(data?.cpu ?? 0).toFixed(1)}%`} icon={Monitor} percent={data?.cpu ?? 0} color="#3b82f6" />
        <MetricCard label="内存占用" value={`${(data?.mem ?? 0).toFixed(1)}%`} icon={MemoryStick} percent={data?.mem ?? 0} color="#22c55e" />
        <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: "var(--surface-overlay)" }}>
          <Wifi size={18} style={{ color: "#8b5cf6" }} />
          <span className="text-[13px]" style={{ color: "var(--text-secondary)" }}>网络状态</span>
          <span className="text-[13px] font-medium ml-auto" style={{ color: "var(--text-primary)" }}>{data?.net ?? "—"}</span>
        </div>
      </div>
    </WidgetModalShell>
  );
}

function MetricCard({ label, value, icon: Icon, percent, color }: {
  label: string; value: string; icon: typeof Monitor; percent: number; color: string;
}) {
  return (
    <div className="p-4 rounded-xl space-y-2" style={{ background: "var(--surface-overlay)" }}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon size={16} style={{ color }} />
          <span className="text-[13px]" style={{ color: "var(--text-secondary)" }}>{label}</span>
        </div>
        <span className="text-[14px] font-mono font-medium" style={{ color }}>{value}</span>
      </div>
      <div className="w-full h-2.5 rounded-full overflow-hidden" style={{ background: "var(--border-subtle)" }}>
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(percent, 100)}%`, background: color }} />
      </div>
    </div>
  );
}

/* ============ 代码片段弹窗 ============ */
function SnippetModal({ onClose }: { onClose: () => void }) {
  const snippets = [
    { id: "s1", title: "React useEffect", lang: "tsx", code: "useEffect(() => {\n  // effect\n  return () => {\n    // cleanup\n  };\n}, []);" },
    { id: "s2", title: "Rust 匹配", lang: "rust", code: "match value {\n  Some(v) => println!(\"{}\", v),\n  None => println!(\"None\"),\n}" },
    { id: "s3", title: "Tailwind 居中", lang: "html", code: '<div className="flex items-center justify-center">\n  <!-- content -->\n</div>' },
  ];
  const [copied, setCopied] = useState<string | null>(null);

  const copy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 1500);
  };

  return (
    <WidgetModalShell title="代码片段" onClose={onClose}>
      <div className="space-y-3">
        {snippets.map((s) => (
          <div key={s.id} className="rounded-xl overflow-hidden border" style={{ borderColor: "var(--border-subtle)" }}>
            <div className="flex items-center justify-between px-3 py-2" style={{ background: "var(--surface-elevated)" }}>
              <span className="text-[12px] font-medium" style={{ color: "var(--text-primary)" }}>{s.title}</span>
              <button onClick={() => copy(s.id, s.code)} className="flex items-center gap-1 text-[11px] transition-colors" style={{ color: copied === s.id ? "var(--color-primary)" : "var(--text-muted)" }}>
                {copied === s.id ? <Check size={12} /> : <Copy size={12} />}
                {copied === s.id ? "已复制" : "复制"}
              </button>
            </div>
            <pre className="p-3 text-[12px] font-mono overflow-auto" style={{ background: "var(--surface-overlay)", color: "var(--text-secondary)" }}>{s.code}</pre>
          </div>
        ))}
      </div>
    </WidgetModalShell>
  );
}

/* ============ 时间转换弹窗 ============ */
function TimeModal({ onClose }: { onClose: () => void }) {
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);

  const ts = Math.floor(now.getTime() / 1000);
  const zones = [
    { name: "北京时间", offset: 8 },
    { name: "东京", offset: 9 },
    { name: "伦敦", offset: 0 },
    { name: "纽约", offset: -5 },
    { name: "洛杉矶", offset: -8 },
  ];

  const fmt = (offset: number) => {
    const d = new Date(now.getTime() + offset * 3600_000);
    return d.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
  };

  return (
    <WidgetModalShell title="时间转换" onClose={onClose}>
      <div className="space-y-4">
        <div className="p-4 rounded-xl text-center" style={{ background: "var(--surface-overlay)" }}>
          <div className="text-[11px] mb-1" style={{ color: "var(--text-muted)" }}>Unix 时间戳</div>
          <div className="text-[24px] font-mono font-bold" style={{ color: "var(--color-primary)" }}>{ts}</div>
          <div className="text-[11px] mt-1" style={{ color: "var(--text-muted)" }}>{now.toISOString()}</div>
        </div>
        <div className="space-y-2">
          {zones.map((z) => (
            <div key={z.name} className="flex items-center justify-between p-3 rounded-xl" style={{ background: "var(--surface-overlay)" }}>
              <div className="flex items-center gap-2">
                <Globe size={14} style={{ color: "var(--text-muted)" }} />
                <span className="text-[13px]" style={{ color: "var(--text-secondary)" }}>{z.name}</span>
              </div>
              <span className="text-[15px] font-mono font-medium" style={{ color: "var(--text-primary)" }}>{fmt(z.offset)}</span>
            </div>
          ))}
        </div>
      </div>
    </WidgetModalShell>
  );
}

/* ============ 正则工具弹窗 ============ */
function RegexModal({ onClose }: { onClose: () => void }) {
  const [pattern, setPattern] = useState("[A-Za-z0-9]+");
  const [text, setText] = useState("Hello World 123");
  const [matches, setMatches] = useState<string[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const re = new RegExp(pattern, "g");
      const m = text.match(re) ?? [];
      setMatches(m);
      setError("");
    } catch (e) {
      setError("正则表达式无效");
      setMatches([]);
    }
  }, [pattern, text]);

  return (
    <WidgetModalShell title="正则工具" onClose={onClose}>
      <div className="space-y-3">
        <div className="space-y-1">
          <label className="text-[11px] font-medium" style={{ color: "var(--text-muted)" }}>正则表达式</label>
          <input value={pattern} onChange={(e) => setPattern(e.target.value)} className="w-full px-3 py-2 rounded-lg text-[13px] border bg-transparent outline-none font-mono" style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }} />
        </div>
        <div className="space-y-1">
          <label className="text-[11px] font-medium" style={{ color: "var(--text-muted)" }}>测试文本</label>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} className="w-full px-3 py-2 rounded-lg text-[13px] border bg-transparent outline-none resize-none" style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }} />
        </div>
        {error && <div className="text-[12px]" style={{ color: "oklch(55% 0.18 25)" }}>{error}</div>}
        <div className="p-3 rounded-xl" style={{ background: "var(--surface-overlay)" }}>
          <div className="text-[11px] mb-2" style={{ color: "var(--text-muted)" }}>匹配结果 ({matches.length})</div>
          <div className="flex flex-wrap gap-1.5">
            {matches.map((m, i) => (
              <span key={i} className="px-2 py-0.5 rounded text-[12px] font-mono" style={{ background: "oklch(from var(--color-primary) l c h / 0.1)", color: "var(--color-primary)" }}>{m}</span>
            ))}
            {matches.length === 0 && !error && <span className="text-[12px]" style={{ color: "var(--text-muted)" }}>无匹配</span>}
          </div>
        </div>
      </div>
    </WidgetModalShell>
  );
}

/* ============ 编码转换弹窗 ============ */
function EncodeModal({ onClose }: { onClose: () => void }) {
  const [input, setInput] = useState("Hello 世界");

  const results = [
    { label: "Base64", value: (() => { try { return btoa(unescape(encodeURIComponent(input))); } catch { return "—"; } })() },
    { label: "URL Encode", value: encodeURIComponent(input) },
    { label: "Unicode", value: Array.from(input).map((c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`).join("") },
    { label: "Hex", value: Array.from(new TextEncoder().encode(input)).map((b) => b.toString(16).padStart(2, "0")).join(" ") },
  ];

  return (
    <WidgetModalShell title="编码转换" onClose={onClose}>
      <div className="space-y-3">
        <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={2} className="w-full px-3 py-2 rounded-lg text-[13px] border bg-transparent outline-none resize-none" style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }} />
        <div className="space-y-2">
          {results.map((r) => (
            <div key={r.label} className="p-3 rounded-xl" style={{ background: "var(--surface-overlay)" }}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-medium" style={{ color: "var(--text-muted)" }}>{r.label}</span>
                <button onClick={() => navigator.clipboard.writeText(r.value)} className="text-[10px] transition-colors" style={{ color: "var(--text-muted)" }}>复制</button>
              </div>
              <div className="text-[12px] font-mono break-all" style={{ color: "var(--text-secondary)" }}>{r.value}</div>
            </div>
          ))}
        </div>
      </div>
    </WidgetModalShell>
  );
}

/* ============ 色值提取弹窗 ============ */
function ColorModal({ onClose }: { onClose: () => void }) {
  const [hex, setHex] = useState("#6366f1");

  const parse = (h: string) => {
    const clean = h.replace("#", "");
    if (clean.length !== 3 && clean.length !== 6) return null;
    const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
    const r = parseInt(full.slice(0, 2), 16);
    const g = parseInt(full.slice(2, 4), 16);
    const b = parseInt(full.slice(4, 6), 16);
    if (isNaN(r) || isNaN(g) || isNaN(b)) return null;
    return { r, g, b };
  };

  const rgb = parse(hex);

  return (
    <WidgetModalShell title="色值提取" onClose={onClose}>
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <input type="color" value={hex} onChange={(e) => setHex(e.target.value)} className="w-12 h-12 rounded cursor-pointer border-0 p-0" />
          <input value={hex} onChange={(e) => setHex(e.target.value)} className="flex-1 px-3 py-2 rounded-lg text-[13px] border bg-transparent outline-none font-mono uppercase" style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }} />
        </div>
        {rgb && (
          <div className="space-y-2">
            {[
              { label: "RGB", value: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})` },
              { label: "HEX", value: hex.toUpperCase() },
              { label: "HSL", value: (() => {
                const r = rgb.r / 255, g = rgb.g / 255, b = rgb.b / 255;
                const max = Math.max(r, g, b), min = Math.min(r, g, b);
                let h = 0, s = 0, l = (max + min) / 2;
                if (max !== min) {
                  const d = max - min;
                  s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
                  switch (max) {
                    case r: h = (g - b) / d + (g < b ? 6 : 0); break;
                    case g: h = (b - r) / d + 2; break;
                    case b: h = (r - g) / d + 4; break;
                  }
                  h /= 6;
                }
                return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
              })() },
            ].map((r) => (
              <div key={r.label} className="flex items-center justify-between p-3 rounded-xl" style={{ background: "var(--surface-overlay)" }}>
                <span className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>{r.label}</span>
                <div className="flex items-center gap-2">
                  <span className="text-[12px] font-mono" style={{ color: "var(--text-secondary)" }}>{r.value}</span>
                  <button onClick={() => navigator.clipboard.writeText(r.value)} className="text-[10px] transition-colors" style={{ color: "var(--text-muted)" }}>复制</button>
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="h-20 rounded-xl" style={{ background: hex }} />
      </div>
    </WidgetModalShell>
  );
}

/* ============ 密码生成弹窗 ============ */
function PasswordModal({ onClose }: { onClose: () => void }) {
  const [len, setLen] = useState(16);
  const [pwd, setPwd] = useState("");
  const [copied, setCopied] = useState(false);

  const generate = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
    let s = "";
    for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * chars.length)];
    setPwd(s);
    setCopied(false);
  };

  useEffect(() => { generate(); }, []);

  return (
    <WidgetModalShell title="密码生成器" onClose={onClose}>
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <span className="text-[12px]" style={{ color: "var(--text-muted)" }}>长度</span>
          <input type="range" min={6} max={32} value={len} onChange={(e) => { setLen(Number(e.target.value)); generate(); }} className="flex-1" />
          <span className="text-[13px] font-mono w-6 text-right" style={{ color: "var(--text-primary)" }}>{len}</span>
        </div>
        <div className="p-4 rounded-xl text-center relative" style={{ background: "var(--surface-overlay)" }}>
          <div className="text-[18px] font-mono font-bold tracking-wider" style={{ color: "var(--color-primary)" }}>{pwd}</div>
          <button
            onClick={() => { navigator.clipboard.writeText(pwd); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg transition-colors"
            style={{ color: copied ? "var(--color-primary)" : "var(--text-muted)" }}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
          </button>
        </div>
        <button
          onClick={generate}
          className="w-full py-2.5 rounded-xl text-[13px] font-medium text-white transition-all hover:opacity-90 flex items-center justify-center gap-2"
          style={{ background: "var(--color-primary)" }}
        >
          <RefreshCw size={14} />
          重新生成
        </button>
      </div>
    </WidgetModalShell>
  );
}

/* ============ JSON 美化弹窗 ============ */
function JsonModal({ onClose }: { onClose: () => void }) {
  const [input, setInput] = useState('{\n  "name": "feiyunDesk",\n  "version": "0.1.0",\n  "features": ["widget", "agent", "vault"]\n}');
  const [error, setError] = useState("");

  const formatted = (() => {
    try {
      const obj = JSON.parse(input);
      setError("");
      return JSON.stringify(obj, null, 2);
    } catch (e) {
      setError("JSON 格式错误");
      return input;
    }
  })();

  return (
    <WidgetModalShell title="JSON 美化" onClose={onClose}>
      <div className="space-y-3">
        <div className="space-y-1">
          <label className="text-[11px] font-medium" style={{ color: "var(--text-muted)" }}>输入</label>
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={6} className="w-full px-3 py-2 rounded-lg text-[12px] border bg-transparent outline-none resize-none font-mono" style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }} />
        </div>
        {error && <div className="text-[12px]" style={{ color: "oklch(55% 0.18 25)" }}>{error}</div>}
        <div className="space-y-1">
          <label className="text-[11px] font-medium" style={{ color: "var(--text-muted)" }}>格式化结果</label>
          <pre className="p-3 rounded-lg text-[12px] font-mono overflow-auto border" style={{ borderColor: "var(--border-subtle)", background: "var(--surface-overlay)", color: "var(--text-secondary)" }}>{formatted}</pre>
        </div>
      </div>
    </WidgetModalShell>
  );
}

/* ============ 通用弹窗外壳 ============ */
function WidgetModalShell({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0" style={{ background: "oklch(0% 0 0 / 0.35)" }} />
      <div
        className="relative z-10 w-[520px] max-w-[94vw] max-h-[85vh] flex flex-col glass-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3 border-b shrink-0" style={{ borderColor: "var(--border-subtle)" }}>
          <span className="text-[15px] font-medium" style={{ color: "var(--text-primary)" }}>{title}</span>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded text-text-secondary hover:text-text-primary hover:bg-surface-overlay transition-all duration-150">
            <X size={16} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

/* ============ 主组件 ============ */
export function WidgetPage() {
  const [activeCategory, setActiveCategory] = useState("all");
  const [activeWidget, setActiveWidget] = useState<string | null>(null);

  const filtered = widgets.filter((w) => activeCategory === "all" || w.category === activeCategory);

  return (
    <div className="flex flex-col h-full p-5">
      {/* 标题 */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-[18px] font-semibold tracking-tight" style={{ color: "var(--text-primary)" }}>创意工坊</h2>
          <p className="text-[12px] mt-0.5" style={{ color: "var(--text-muted)" }}>点击卡片直接使用小工具</p>
        </div>
      </div>

      {/* 分类 */}
      <div className="flex items-center gap-2 mb-5">
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setActiveCategory(c.id)}
            className="px-3 py-1.5 rounded-full text-[12px] font-medium transition-all"
            style={{
              color: activeCategory === c.id ? "#fff" : "var(--text-secondary)",
              background: activeCategory === c.id ? "var(--color-primary)" : "var(--surface-overlay)",
            }}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* 创意不规则网格 */}
      <div className="flex-1 overflow-y-auto">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 auto-rows-min">
          {filtered.map((widget) => {
            const Icon = widget.icon;
            return (
              <button
                key={widget.id}
                onClick={() => setActiveWidget(widget.id)}
                className="group relative flex flex-col items-start gap-3 p-5 text-left transition-all duration-300 overflow-hidden"
                style={{
                  gridColumn: widget.colSpan > 1 ? `span ${widget.colSpan}` : undefined,
                  gridRow: widget.rowSpan > 1 ? `span ${widget.rowSpan}` : undefined,
                  background: widget.gradient,
                  borderRadius: widget.colSpan > 1 ? "20px" : "16px",
                  border: "1px solid oklch(from var(--border-subtle) l c h / 0.3)",
                  transform: `rotate(${widget.rotate}deg)`,
                }}
              >
                {/* 悬浮光晕 */}
                <div
                  className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                  style={{ background: `radial-gradient(circle at 80% 20%, ${widget.accent}22 0%, transparent 60%)` }}
                />
                {/* 顶部装饰线 */}
                <div
                  className="absolute top-0 left-6 right-6 h-[3px] rounded-full opacity-60 group-hover:opacity-100 transition-opacity"
                  style={{ background: widget.accent }}
                />

                <div
                  className="relative w-11 h-11 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6"
                  style={{ background: `${widget.accent}20`, backdropFilter: "blur(4px)" }}
                >
                  <Icon size={22} style={{ color: widget.accent }} />
                </div>
                <div className="relative">
                  <span className="text-[15px] font-bold block" style={{ color: "var(--text-primary)" }}>
                    {widget.name}
                  </span>
                  <span className="text-[12px] leading-relaxed mt-1 block" style={{ color: "var(--text-secondary)" }}>
                    {widget.description}
                  </span>
                </div>

                {/* 右下角装饰图标 */}
                <Icon
                  size={56}
                  className="absolute -bottom-3 -right-3 opacity-[0.06] group-hover:opacity-[0.12] transition-opacity duration-500 group-hover:rotate-12"
                  style={{ color: widget.accent }}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* 弹窗路由 */}
      {activeWidget === "w1" && <HardwareModal onClose={() => setActiveWidget(null)} />}
      {activeWidget === "w2" && <SnippetModal onClose={() => setActiveWidget(null)} />}
      {activeWidget === "w3" && <TimeModal onClose={() => setActiveWidget(null)} />}
      {activeWidget === "w4" && <RegexModal onClose={() => setActiveWidget(null)} />}
      {activeWidget === "w5" && <EncodeModal onClose={() => setActiveWidget(null)} />}
      {activeWidget === "w6" && <ColorModal onClose={() => setActiveWidget(null)} />}
      {activeWidget === "w7" && <PasswordModal onClose={() => setActiveWidget(null)} />}
      {activeWidget === "w8" && <JsonModal onClose={() => setActiveWidget(null)} />}
    </div>
  );
}
