import { useState } from "react";
import {
  FolderKanban,
  Plus,
  Play,
  Square,
  Terminal,
  Settings,
  GitBranch,
  ChevronRight,
  X,
  Globe,
  Database,
  CheckCircle2,
  Loader2,
  Save,
  Trash2,
  Command,
  FileCode,
} from "lucide-react";

interface Project {
  id: string;
  name: string;
  status: "idle" | "running" | "stopped";
  version: string;
  path: string;
  lastRun: string;
  port?: number;
  pid?: number;
  startCmd: string;
  stopCmd: string;
  envVars: Record<string, string>;
}

const demoProjects: Project[] = [
  { id: "p1", name: "飞云工作台", status: "running", version: "v0.1.0", path: "~/projects/feiyunDesk", lastRun: "2026-07-02 09:00", port: 1420, pid: 8842, startCmd: "npm run tauri-dev", stopCmd: "taskkill /PID {pid} /F", envVars: { NODE_ENV: "development", RUST_BACKTRACE: "1" } },
  { id: "p2", name: "API 网关服务", status: "stopped", version: "v2.3.1", path: "~/projects/api-gateway", lastRun: "2026-07-01 18:30", port: 8080, startCmd: "go run main.go", stopCmd: "taskkill /PID {pid} /F", envVars: { GO_ENV: "production", DB_HOST: "localhost" } },
  { id: "p3", name: "数据同步工具", status: "idle", version: "v1.0.0", path: "~/projects/sync-tool", lastRun: "—", port: 3000, startCmd: "node index.js", stopCmd: "taskkill /PID {pid} /F", envVars: { NODE_ENV: "production" } },
];

const statusConfig = {
  running: { label: "运行中", color: "var(--color-primary)", bg: "oklch(from var(--color-primary) l c h / 0.12)", dot: true },
  stopped: { label: "已停止", color: "var(--text-muted)", bg: "var(--surface-elevated)", dot: false },
  idle: { label: "未启动", color: "var(--text-muted)", bg: "var(--surface-elevated)", dot: false },
};

export function ProjectPage() {
  const [projects, setProjects] = useState<Project[]>(demoProjects);
  const [activeProject, setActiveProject] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPath, setNewPath] = useState("");
  const [newStartCmd, setNewStartCmd] = useState("");
  const [logOpen, setLogOpen] = useState(false);
  const [logContent, setLogContent] = useState("");
  const [envOpen, setEnvOpen] = useState(false);
  const [envProject, setEnvProject] = useState<Project | null>(null);
  const [flowOpen, setFlowOpen] = useState(false);
  const [flowProject, setFlowProject] = useState<Project | null>(null);

  const toggleStatus = (id: string) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        if (p.status === "running") {
          // 停止（模拟：替换占位符）
          return { ...p, status: "stopped" as const, lastRun: new Date().toLocaleString("zh-CN") };
        } else {
          // 启动
          const newPid = Math.floor(Math.random() * 9000 + 1000);
          return { ...p, status: "running" as const, lastRun: new Date().toLocaleString("zh-CN"), pid: newPid };
        }
      })
    );
  };

  const handleCreate = () => {
    if (!newName.trim()) return;
    const id = `p${Date.now()}`;
    setProjects((prev) => [
      ...prev,
      {
        id,
        name: newName.trim(),
        status: "idle",
        version: "v0.1.0",
        path: newPath.trim() || `~/projects/${newName.trim().toLowerCase().replace(/\s+/g, "-")}`,
        lastRun: "—",
        port: 3000 + prev.length,
        startCmd: newStartCmd.trim() || "npm start",
        stopCmd: "taskkill /PID {pid} /F",
        envVars: { NODE_ENV: "development" },
      },
    ]);
    setNewName("");
    setNewPath("");
    setNewStartCmd("");
    setCreateOpen(false);
  };

  const handleDelete = (id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
    if (activeProject === id) setActiveProject(null);
  };

  const openLog = (project: Project) => {
    const lines = [
      `[${project.lastRun}] [INFO] 项目 ${project.name} 启动`,
      `[${project.lastRun}] [INFO] 工作目录: ${project.path}`,
      `[${project.lastRun}] [INFO] 版本: ${project.version}`,
      project.status === "running"
        ? `[${new Date().toLocaleString("zh-CN")}] [INFO] 服务运行中... PID: ${project.pid ?? "—"}`
        : `[${new Date().toLocaleString("zh-CN")}] [WARN] 服务未启动`,
      `[${new Date().toLocaleString("zh-CN")}] [INFO] 监听端口: ${project.port ?? "—"}`,
      `[${new Date().toLocaleString("zh-CN")}] [INFO] 启动命令: ${project.startCmd}`,
      `[${new Date().toLocaleString("zh-CN")}] [INFO] 停止命令: ${project.stopCmd}`,
    ];
    setLogContent(lines.join("\n"));
    setLogOpen(true);
  };

  const openEnv = (project: Project) => {
    setEnvProject(project);
    setEnvOpen(true);
  };

  const openFlow = (project: Project) => {
    setFlowProject(project);
    setFlowOpen(true);
  };

  const updateProjectEnv = (updated: Project) => {
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    setEnvProject(updated);
  };

  return (
    <div className="flex flex-col h-full p-5">
      {/* 标题 */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-[18px] font-semibold tracking-tight" style={{ color: "var(--text-primary)" }}>项目总控</h2>
          <p className="text-[12px] mt-0.5" style={{ color: "var(--text-muted)" }}>管理本地项目的运行与部署</p>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-medium text-white transition-all hover:opacity-90 active:scale-95"
          style={{ background: "var(--color-primary)" }}
        >
          <Plus size={14} />
          新建项目
        </button>
      </div>

      {/* 项目卡片网格 */}
      <div className="flex-1 overflow-y-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {projects.map((project) => {
            const cfg = statusConfig[project.status];
            const isExpanded = activeProject === project.id;
            return (
              <div
                key={project.id}
                className="group relative rounded-2xl border overflow-hidden transition-all duration-300 hover:shadow-lg"
                style={{ borderColor: "var(--border-subtle)", background: "var(--surface-overlay)" }}
              >
                {/* 左侧状态条 */}
                <div
                  className="absolute left-0 top-0 bottom-0 w-1 transition-colors duration-300"
                  style={{ background: cfg.color }}
                />

                <div className="pl-4 pr-3 py-3">
                  {/* 头部 */}
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-110"
                      style={{ background: "oklch(from var(--color-primary) l c h / 0.1)" }}
                    >
                      <FolderKanban size={20} style={{ color: "var(--color-primary)" }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[14px] font-semibold truncate" style={{ color: "var(--text-primary)" }}>{project.name}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full shrink-0" style={{ background: "var(--surface-elevated)", color: "var(--text-muted)" }}>
                          {project.version}
                        </span>
                      </div>
                      <span className="text-[11px] truncate block" style={{ color: "var(--text-muted)" }}>{project.path}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className="text-[11px] px-2 py-0.5 rounded-full flex items-center gap-1"
                        style={{ background: cfg.bg, color: cfg.color }}
                      >
                        {cfg.dot && <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: cfg.color }} />}
                        {cfg.label}
                      </span>
                      <button
                        onClick={() => toggleStatus(project.id)}
                        className="w-8 h-8 rounded-full flex items-center justify-center transition-all hover:scale-105 active:scale-95"
                        style={{
                          background: project.status === "running" ? "var(--surface-elevated)" : "var(--color-primary)",
                          color: project.status === "running" ? "var(--text-secondary)" : "#fff",
                        }}
                      >
                        {project.status === "running" ? <Square size={13} /> : <Play size={13} />}
                      </button>
                      <button
                        onClick={() => setActiveProject(isExpanded ? null : project.id)}
                        className="w-7 h-7 rounded-full flex items-center justify-center transition-all hover:bg-surface-overlay"
                      >
                        <ChevronRight
                          size={14}
                          style={{ color: "var(--text-muted)", transform: isExpanded ? "rotate(90deg)" : "rotate(0deg)", transition: "transform 0.2s" }}
                        />
                      </button>
                    </div>
                  </div>

                  {/* 展开详情 */}
                  {isExpanded && (
                    <div className="mt-3 pt-3 border-t space-y-3" style={{ borderColor: "var(--border-subtle)" }}>
                      <div className="grid grid-cols-3 gap-2">
                        <button onClick={() => openLog(project)} className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl transition-colors hover:bg-surface-overlay">
                          <Terminal size={16} style={{ color: "var(--text-secondary)" }} />
                          <span className="text-[11px]" style={{ color: "var(--text-secondary)" }}>查看日志</span>
                        </button>
                        <button onClick={() => openEnv(project)} className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl transition-colors hover:bg-surface-overlay">
                          <Settings size={16} style={{ color: "var(--text-secondary)" }} />
                          <span className="text-[11px]" style={{ color: "var(--text-secondary)" }}>环境配置</span>
                        </button>
                        <button onClick={() => openFlow(project)} className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl transition-colors hover:bg-surface-overlay">
                          <GitBranch size={16} style={{ color: "var(--text-secondary)" }} />
                          <span className="text-[11px]" style={{ color: "var(--text-secondary)" }}>工作流</span>
                        </button>
                      </div>
                      <div className="flex items-center gap-4 text-[11px] px-1">
                        <span style={{ color: "var(--text-muted)" }}>端口: <span style={{ color: "var(--text-secondary)" }}>{project.port ?? "—"}</span></span>
                        <span style={{ color: "var(--text-muted)" }}>PID: <span style={{ color: "var(--text-secondary)" }}>{project.pid ?? "—"}</span></span>
                        <span style={{ color: "var(--text-muted)" }}>最后运行: <span style={{ color: "var(--text-secondary)" }}>{project.lastRun}</span></span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] px-1">
                        <Command size={11} style={{ color: "var(--text-muted)" }} />
                        <span className="truncate font-mono" style={{ color: "var(--text-secondary)" }}>{project.startCmd}</span>
                      </div>
                      <button
                        onClick={() => handleDelete(project.id)}
                        className="flex items-center gap-1 text-[11px] px-1 transition-colors hover:text-red-500"
                        style={{ color: "var(--text-muted)" }}
                      >
                        <Trash2 size={11} />
                        删除项目
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 新建项目弹窗 */}
      {createOpen && (
        <Modal title="新建项目" onClose={() => setCreateOpen(false)}>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>项目名称</label>
              <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleCreate()} placeholder="输入项目名称..." className="w-full px-3 py-2 rounded-lg text-[13px] border bg-transparent outline-none" style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }} autoFocus />
            </div>
            <div className="space-y-2">
              <label className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>项目路径（可选）</label>
              <input type="text" value={newPath} onChange={(e) => setNewPath(e.target.value)} placeholder="~/projects/..." className="w-full px-3 py-2 rounded-lg text-[13px] border bg-transparent outline-none" style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }} />
            </div>
            <div className="space-y-2">
              <label className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>启动命令</label>
              <div className="flex items-center gap-2">
                <Command size={14} style={{ color: "var(--text-muted)" }} />
                <input type="text" value={newStartCmd} onChange={(e) => setNewStartCmd(e.target.value)} placeholder="npm start / go run main.go / python app.py" className="flex-1 px-3 py-2 rounded-lg text-[13px] border bg-transparent outline-none" style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }} />
              </div>
            </div>
            <button onClick={handleCreate} disabled={!newName.trim()} className="w-full py-2.5 rounded-lg text-[13px] font-medium text-white transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-40" style={{ background: "var(--color-primary)" }}>
              创建
            </button>
          </div>
        </Modal>
      )}

      {/* 日志弹窗 */}
      {logOpen && (
        <Modal title="运行日志" onClose={() => setLogOpen(false)}>
          <pre className="text-[12px] leading-relaxed font-mono whitespace-pre-wrap" style={{ color: "var(--text-secondary)" }}>{logContent}</pre>
        </Modal>
      )}

      {/* 环境配置弹窗（可编辑） */}
      {envOpen && envProject && (
        <EnvConfigModal
          project={envProject}
          onClose={() => setEnvOpen(false)}
          onSave={updateProjectEnv}
        />
      )}

      {/* 工作流弹窗 */}
      {flowOpen && flowProject && (
        <Modal title={`${flowProject.name} — 工作流`} onClose={() => setFlowOpen(false)}>
          <div className="space-y-3">
            {[
              { step: 1, title: "代码提交", desc: "git push origin main", status: "completed" as const },
              { step: 2, title: "单元测试", desc: "cargo test && npm run test", status: "completed" as const },
              { step: 3, title: "构建打包", desc: flowProject.startCmd, status: flowProject.status === "running" ? "running" as const : "pending" as const },
              { step: 4, title: "部署上线", desc: "scp ./dist user@server:/app", status: "pending" as const },
            ].map((s, idx, arr) => (
              <div key={s.step} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0"
                    style={{
                      background: s.status === "completed" ? "var(--color-primary)" : s.status === "running" ? "var(--color-accent)" : "var(--surface-elevated)",
                      color: s.status === "pending" ? "var(--text-muted)" : "#fff",
                    }}
                  >
                    {s.status === "completed" ? <CheckCircle2 size={14} /> : s.step}
                  </div>
                  {idx < arr.length - 1 && (
                    <div className="w-px flex-1 mt-1" style={{ background: s.status === "completed" ? "var(--color-primary)" : "var(--border-subtle)" }} />
                  )}
                </div>
                <div className="pb-4 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-medium" style={{ color: s.status === "pending" ? "var(--text-muted)" : "var(--text-primary)" }}>{s.title}</span>
                    {s.status === "running" && <Loader2 size={12} className="animate-spin" style={{ color: "var(--color-accent)" }} />}
                  </div>
                  <span className="text-[11px] font-mono" style={{ color: "var(--text-muted)" }}>{s.desc}</span>
                </div>
              </div>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}

/* 环境配置弹窗 */
function EnvConfigModal({ project, onClose, onSave }: { project: Project; onClose: () => void; onSave: (p: Project) => void }) {
  const [startCmd, setStartCmd] = useState(project.startCmd);
  const [stopCmd, setStopCmd] = useState(project.stopCmd);
  const [port, setPort] = useState(project.port ?? "");
  const [envVars, setEnvVars] = useState<Record<string, string>>(project.envVars);
  const [newKey, setNewKey] = useState("");
  const [newVal, setNewVal] = useState("");

  const handleSave = () => {
    onSave({
      ...project,
      startCmd,
      stopCmd,
      port: typeof port === "number" ? port : Number(port) || undefined,
      envVars,
    });
  };

  const addEnv = () => {
    if (!newKey.trim()) return;
    setEnvVars((prev) => ({ ...prev, [newKey.trim()]: newVal }));
    setNewKey("");
    setNewVal("");
  };

  const removeEnv = (key: string) => {
    setEnvVars((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  return (
    <Modal title={`${project.name} — 环境配置`} onClose={onClose}>
      <div className="space-y-5">
        {/* 启动命令 */}
        <div className="space-y-2">
          <label className="text-[12px] font-medium flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
            <Command size={12} /> 启动命令
          </label>
          <input
            value={startCmd}
            onChange={(e) => setStartCmd(e.target.value)}
            className="w-full px-3 py-2 rounded-lg text-[13px] border bg-transparent outline-none font-mono"
            style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
          />
        </div>

        {/* 停止命令 */}
        <div className="space-y-2">
          <label className="text-[12px] font-medium flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
            <Square size={12} /> 停止命令
          </label>
          <input
            value={stopCmd}
            onChange={(e) => setStopCmd(e.target.value)}
            placeholder="支持 {pid} {port} 占位符"
            className="w-full px-3 py-2 rounded-lg text-[13px] border bg-transparent outline-none font-mono"
            style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
          />
          <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>可用占位符：{'{pid}'} 进程号、{'{port}'} 端口号</p>
        </div>

        {/* 端口 */}
        <div className="space-y-2">
          <label className="text-[12px] font-medium flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
            <Globe size={12} /> 监听端口
          </label>
          <input
            type="number"
            value={port}
            onChange={(e) => setPort(Number(e.target.value))}
            className="w-32 px-3 py-2 rounded-lg text-[13px] border bg-transparent outline-none font-mono"
            style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
          />
        </div>

        {/* 环境变量 */}
        <div className="space-y-2">
          <label className="text-[12px] font-medium flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
            <Database size={12} /> 环境变量
          </label>
          <div className="space-y-2">
            {Object.entries(envVars).map(([k, v]) => (
              <div key={k} className="flex items-center gap-2 p-2.5 rounded-lg" style={{ background: "var(--surface-overlay)" }}>
                <FileCode size={12} style={{ color: "var(--color-primary)", flexShrink: 0 }} />
                <span className="text-[12px] font-mono w-32 truncate" style={{ color: "var(--color-primary)" }}>{k}</span>
                <span className="text-[12px] font-mono flex-1 truncate" style={{ color: "var(--text-secondary)" }}>{v}</span>
                <button onClick={() => removeEnv(k)} className="p-0.5 rounded hover:bg-surface-elevated" style={{ color: "var(--text-muted)" }}>
                  <X size={12} />
                </button>
              </div>
            ))}
            <div className="flex items-center gap-2">
              <input
                value={newKey}
                onChange={(e) => setNewKey(e.target.value)}
                placeholder="变量名"
                className="flex-1 px-3 py-2 rounded-lg text-[12px] border bg-transparent outline-none font-mono"
                style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
                onKeyDown={(e) => e.key === "Enter" && addEnv()}
              />
              <input
                value={newVal}
                onChange={(e) => setNewVal(e.target.value)}
                placeholder="值"
                className="flex-1 px-3 py-2 rounded-lg text-[12px] border bg-transparent outline-none"
                style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
                onKeyDown={(e) => e.key === "Enter" && addEnv()}
              />
              <button
                onClick={addEnv}
                disabled={!newKey.trim()}
                className="px-3 py-2 rounded-lg text-[12px] text-white transition-opacity hover:opacity-90 disabled:opacity-40"
                style={{ background: "var(--color-primary)" }}
              >
                添加
              </button>
            </div>
          </div>
        </div>

        <button
          onClick={handleSave}
          className="w-full py-2.5 rounded-lg text-[13px] font-medium text-white transition-all hover:opacity-90 flex items-center justify-center gap-2"
          style={{ background: "var(--color-primary)" }}
        >
          <Save size={14} />
          保存配置
        </button>
      </div>
    </Modal>
  );
}

/* ============ 通用组件 ============ */
function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0" style={{ background: "oklch(0% 0 0 / 0.3)" }} />
      <div className="relative z-10 w-[560px] max-w-[94vw] max-h-[85vh] flex flex-col glass-modal" onClick={(e) => e.stopPropagation()}>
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

