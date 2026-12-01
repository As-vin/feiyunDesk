import { useState, useCallback, useEffect } from "react";
import {
  Bot,
  FileText,
  Image,
  Video,
  Code,
  CheckCircle2,
  Circle,
  Send,
  Sparkles,
  Loader2,
  Trash2,
  Plus,
  X,
  Pencil,
  Music,
  Globe,
  Database,
  Shield,
  Zap,
  BarChart3,
  PenTool,
  type LucideIcon,
} from "lucide-react";

interface Agent {
  id: string;
  name: string;
  type: string;
  description: string;
  icon: string;
  color: string;
  bg: string;
}

const iconMap: Record<string, LucideIcon> = {
  Bot, FileText, Image, Video, Code, Music, Globe, Database, Shield, Zap, BarChart3, PenTool,
};

const colorOptions = [
  { value: "oklch(55% 0.18 255)", label: "蓝" },
  { value: "oklch(60% 0.18 340)", label: "粉" },
  { value: "oklch(55% 0.18 25)", label: "红" },
  { value: "oklch(60% 0.15 145)", label: "绿" },
  { value: "oklch(65% 0.14 80)", label: "黄" },
  { value: "oklch(58% 0.16 300)", label: "紫" },
  { value: "oklch(55% 0.18 25)", label: "橙" },
  { value: "oklch(55% 0.16 200)", label: "青" },
];

const defaultAgents: Agent[] = [
  { id: "doc", name: "文档助手", type: "doc", description: "总结、翻译、改写、PDF 解析", icon: "FileText", color: "oklch(55% 0.18 255)", bg: "oklch(from oklch(55% 0.18 255) l c h / 0.08)" },
  { id: "img", name: "图片助手", type: "image", description: "识图、绘图、图片内容分析", icon: "Image", color: "oklch(60% 0.18 340)", bg: "oklch(from oklch(60% 0.18 340) l c h / 0.08)" },
  { id: "vid", name: "视频助手", type: "video", description: "字幕提取、画面分析、视频摘要", icon: "Video", color: "oklch(55% 0.18 25)", bg: "oklch(from oklch(55% 0.18 25) l c h / 0.08)" },
  { id: "dev", name: "开发助手", type: "dev", description: "代码生成、bug 排查、脚本编写", icon: "Code", color: "oklch(60% 0.15 145)", bg: "oklch(from oklch(60% 0.15 145) l c h / 0.08)" },
];

interface Task {
  id: string;
  name: string;
  status: "pending" | "running" | "completed";
  agent: string;
  agentColor: string;
  createdAt: string;
  progress: number;
}

const demoTasks: Task[] = [
  { id: "t1", name: "总结产品需求文档", status: "completed", agent: "文档助手", agentColor: defaultAgents[0].color, createdAt: "2026-07-01 10:30", progress: 100 },
  { id: "t2", name: "分析 UI 设计稿", status: "running", agent: "图片助手", agentColor: defaultAgents[1].color, createdAt: "2026-07-02 14:20", progress: 65 },
  { id: "t3", name: "生成登录接口代码", status: "pending", agent: "开发助手", agentColor: defaultAgents[3].color, createdAt: "2026-07-02 16:00", progress: 0 },
];

export function AgentPage() {
  const [agents, setAgents] = useState<Agent[]>(defaultAgents);
  const [activeAgent, setActiveAgent] = useState<string | null>(null);
  const [tasks, setTasks] = useState<Task[]>(demoTasks);
  const [prompt, setPrompt] = useState("");
  const [agentModalOpen, setAgentModalOpen] = useState(false);
  const [editingAgent, setEditingAgent] = useState<Agent | null>(null);

  // running 任务的进度动画
  useEffect(() => {
    const interval = setInterval(() => {
      setTasks((prev) =>
        prev.map((t) => {
          if (t.status !== "running") return t;
          const next = Math.min(t.progress + Math.random() * 8 + 2, 95);
          return { ...t, progress: next };
        })
      );
    }, 800);
    return () => clearInterval(interval);
  }, []);

  const runTask = useCallback(() => {
    if (!prompt.trim() || !activeAgent) return;
    const agent = agents.find((a) => a.id === activeAgent);
    const id = Date.now().toString();
    const newTask: Task = {
      id,
      name: prompt.trim(),
      status: "pending",
      agent: agent?.name ?? "Agent",
      agentColor: agent?.color ?? "var(--color-primary)",
      createdAt: new Date().toLocaleString("zh-CN"),
      progress: 0,
    };
    setTasks((prev) => [newTask, ...prev]);
    setPrompt("");

    setTimeout(() => {
      setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status: "running", progress: 10 } : t)));
    }, 1200);

    setTimeout(() => {
      setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status: "completed", progress: 100 } : t)));
    }, 5000 + Math.random() * 3000);
  }, [prompt, activeAgent, agents]);

  const removeTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const addAgent = (agent: Agent) => {
    setAgents((prev) => [...prev, agent]);
  };

  const updateAgent = (agent: Agent) => {
    setAgents((prev) => prev.map((a) => (a.id === agent.id ? agent : a)));
  };

  const deleteAgent = (id: string) => {
    setAgents((prev) => prev.filter((a) => a.id !== id));
    if (activeAgent === id) setActiveAgent(null);
  };

  const openAddModal = () => {
    setEditingAgent(null);
    setAgentModalOpen(true);
  };

  const openEditModal = (agent: Agent) => {
    setEditingAgent(agent);
    setAgentModalOpen(true);
  };

  const agentName = agents.find((a) => a.id === activeAgent)?.name ?? null;

  return (
    <div className="flex flex-col h-full p-5">
      {/* 标题 */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-[18px] font-semibold tracking-tight" style={{ color: "var(--text-primary)" }}>智能 Agent</h2>
          <p className="text-[12px] mt-0.5" style={{ color: "var(--text-muted)" }}>选择智能体，输入指令即可执行</p>
        </div>
        <button
          onClick={openAddModal}
          className="flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-medium text-white transition-all hover:opacity-90 active:scale-95"
          style={{ background: "var(--color-primary)" }}
        >
          <Plus size={14} />
          新增 Agent
        </button>
      </div>

      {/* 智能体卡片 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        {agents.map((agent) => {
          const Icon = iconMap[agent.icon] ?? Bot;
          const isActive = activeAgent === agent.id;
          return (
            <div
              key={agent.id}
              className="group relative flex flex-col items-start gap-2.5 p-4 rounded-2xl border text-left transition-all duration-300 hover:-translate-y-0.5 overflow-hidden"
              style={{
                borderColor: isActive ? agent.color : "var(--border-subtle)",
                background: isActive ? agent.bg : "var(--surface-overlay)",
              }}
            >
              {/* 编辑/删除按钮 */}
              <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={(e) => { e.stopPropagation(); openEditModal(agent); }}
                  className="p-1 rounded transition-colors hover:bg-surface-elevated"
                  style={{ color: "var(--text-muted)" }}
                  title="编辑"
                >
                  <Pencil size={11} />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); deleteAgent(agent.id); }}
                  className="p-1 rounded transition-colors hover:bg-surface-elevated"
                  style={{ color: "var(--text-muted)" }}
                  title="删除"
                >
                  <Trash2 size={11} />
                </button>
              </div>

              {/* 顶部光条 */}
              <div
                className="absolute top-0 left-4 right-4 h-[2px] rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                style={{ background: agent.color, opacity: isActive ? 1 : undefined }}
                onClick={() => setActiveAgent(isActive ? null : agent.id)}
              />
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 cursor-pointer"
                style={{ background: agent.color }}
                onClick={() => setActiveAgent(isActive ? null : agent.id)}
              >
                <Icon size={20} className="text-white" />
              </div>
              <div className="cursor-pointer" onClick={() => setActiveAgent(isActive ? null : agent.id)}>
                <span className="text-[13px] font-semibold block" style={{ color: "var(--text-primary)" }}>{agent.name}</span>
                <span className="text-[11px] leading-relaxed block mt-0.5" style={{ color: "var(--text-muted)" }}>{agent.description}</span>
              </div>
              {isActive && (
                <div className="absolute top-3 right-3 w-2 h-2 rounded-full" style={{ background: agent.color }} />
              )}
            </div>
          );
        })}
      </div>

      {/* 指令输入 */}
      <div className="flex items-center gap-2 mb-5 px-4 py-3 rounded-2xl border transition-all" style={{ borderColor: activeAgent ? "var(--color-primary)" : "var(--border-subtle)", background: "var(--surface-overlay)" }}>
        <Sparkles size={16} style={{ color: activeAgent ? "var(--color-primary)" : "var(--text-muted)", transition: "color 0.2s" }} />
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && runTask()}
          placeholder={activeAgent ? `对 ${agentName} 输入指令...` : "先选择一个智能体"}
          disabled={!activeAgent}
          className="flex-1 bg-transparent outline-none text-[13px]"
          style={{ color: "var(--text-secondary)" }}
        />
        <button
          onClick={runTask}
          disabled={!activeAgent || !prompt.trim()}
          className="w-8 h-8 rounded-full flex items-center justify-center transition-all hover:scale-105 active:scale-95 disabled:opacity-30 disabled:hover:scale-100"
          style={{ background: "var(--color-primary)", color: "#fff" }}
        >
          <Send size={14} />
        </button>
      </div>

      {/* 任务队列 */}
      <div className="flex-1 overflow-y-auto min-h-0">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>任务队列</span>
          <span className="text-[11px] px-2 py-0.5 rounded-full" style={{ background: "var(--surface-overlay)", color: "var(--text-muted)" }}>
            {tasks.length} 条
          </span>
        </div>
        <div className="space-y-2">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="group relative flex flex-col gap-2 p-3 rounded-xl transition-all"
              style={{ background: "var(--surface-overlay)" }}
            >
              <div className="flex items-center gap-3">
                {task.status === "completed" ? (
                  <CheckCircle2 size={16} style={{ color: "var(--color-primary)" }} />
                ) : task.status === "running" ? (
                  <Loader2 size={16} className="animate-spin" style={{ color: task.agentColor }} />
                ) : (
                  <Circle size={16} style={{ color: "var(--text-muted)" }} />
                )}
                <span className="flex-1 text-[13px] truncate" style={{ color: "var(--text-primary)" }}>{task.name}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full shrink-0" style={{ background: "oklch(from var(--surface-elevated) l c h / 0.5)", color: "var(--text-muted)" }}>
                  {task.agent}
                </span>
                <button onClick={() => removeTask(task.id)} className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5" style={{ color: "var(--text-muted)" }}>
                  <Trash2 size={12} />
                </button>
              </div>

              {/* 进度条 */}
              {(task.status === "running" || task.status === "completed") && (
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "var(--border-subtle)" }}>
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${task.progress}%`, background: task.agentColor }}
                    />
                  </div>
                  <span className="text-[10px] font-mono w-8 text-right" style={{ color: "var(--text-muted)" }}>{Math.round(task.progress)}%</span>
                </div>
              )}

              <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>{task.createdAt}</span>
            </div>
          ))}
          {tasks.length === 0 && (
            <div className="flex flex-col items-center justify-center py-10 gap-2" style={{ color: "var(--text-muted)" }}>
              <Bot size={28} />
              <span className="text-[13px]">暂无任务</span>
            </div>
          )}
        </div>
      </div>

      {/* Agent 配置弹窗 */}
      {agentModalOpen && (
        <AgentConfigModal
          agent={editingAgent}
          onClose={() => setAgentModalOpen(false)}
          onSave={(agent) => {
            if (editingAgent) {
              updateAgent(agent);
            } else {
              addAgent(agent);
            }
            setAgentModalOpen(false);
          }}
        />
      )}
    </div>
  );
}

/* Agent 配置弹窗 */
function AgentConfigModal({ agent, onClose, onSave }: { agent: Agent | null; onClose: () => void; onSave: (agent: Agent) => void }) {
  const [name, setName] = useState(agent?.name ?? "");
  const [description, setDescription] = useState(agent?.description ?? "");
  const [icon, setIcon] = useState(agent?.icon ?? "Bot");
  const [color, setColor] = useState(agent?.color ?? colorOptions[0].value);
  const isEdit = !!agent;

  const handleSave = () => {
    if (!name.trim()) return;
    onSave({
      id: agent?.id ?? `agent-${Date.now()}`,
      name: name.trim(),
      type: "custom",
      description: description.trim(),
      icon,
      color,
      bg: `oklch(from ${color} l c h / 0.08)`,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0" style={{ background: "oklch(0% 0 0 / 0.3)" }} />
      <div className="relative z-10 w-[480px] max-w-[92vw] flex flex-col glass-modal" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-3 border-b" style={{ borderColor: "var(--border-subtle)" }}>
          <span className="text-[15px] font-medium" style={{ color: "var(--text-primary)" }}>{isEdit ? "编辑 Agent" : "新增 Agent"}</span>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded text-text-secondary hover:text-text-primary hover:bg-surface-overlay transition-all"><X size={16} /></button>
        </div>
        <div className="p-5 space-y-4">
          <div className="space-y-2">
            <label className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>名称</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="如：数据分析助手" className="w-full px-3 py-2 rounded-lg text-[13px] border bg-transparent outline-none" style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }} autoFocus />
          </div>
          <div className="space-y-2">
            <label className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>描述</label>
            <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="描述此 Agent 的能力..." className="w-full px-3 py-2 rounded-lg text-[13px] border bg-transparent outline-none" style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }} />
          </div>
          <div className="space-y-2">
            <label className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>图标</label>
            <div className="flex flex-wrap gap-2">
              {Object.entries(iconMap).map(([key, Icon]) => (
                <button
                  key={key}
                  onClick={() => setIcon(key)}
                  className="w-9 h-9 rounded-lg flex items-center justify-center transition-all border"
                  style={{
                    borderColor: icon === key ? color : "var(--border-subtle)",
                    background: icon === key ? `${color}18` : "var(--surface-overlay)",
                    color: icon === key ? color : "var(--text-muted)",
                  }}
                >
                  <Icon size={16} />
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>主题色</label>
            <div className="flex flex-wrap gap-2">
              {colorOptions.map((c) => (
                <button
                  key={c.value}
                  onClick={() => setColor(c.value)}
                  className="w-8 h-8 rounded-full border-2 transition-all"
                  style={{
                    background: c.value,
                    borderColor: color === c.value ? "var(--text-primary)" : "transparent",
                    transform: color === c.value ? "scale(1.15)" : "scale(1)",
                  }}
                  title={c.label}
                />
              ))}
            </div>
          </div>
          <button
            onClick={handleSave}
            disabled={!name.trim()}
            className="w-full py-2.5 rounded-lg text-[13px] font-medium text-white transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-40"
            style={{ background: "var(--color-primary)" }}
          >
            {isEdit ? "保存修改" : "创建 Agent"}
          </button>
        </div>
      </div>
    </div>
  );
}
