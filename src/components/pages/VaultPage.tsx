import { useState, useCallback, useRef } from "react";
import {
  Search,
  FolderOpen,
  FileText,
  Image,
  Music,
  Video,
  Star,
  Plus,
  X,
  Eye,
  Clock,
  Tag,
  Save,
  Edit3,
  Upload,
  FileSpreadsheet,
  FileCode,
  FileType,
  File,
  Trash2,
  Play,
  Pause,
} from "lucide-react";
import { useTaskStore } from "@/store/useTaskStore";

interface VaultItem {
  id: string;
  name: string;
  type: "folder" | "note" | "doc" | "image" | "audio" | "video" | "pdf" | "code" | "excel" | "word" | "ppt" | "html";
  updatedAt: string;
  tags: string[];
  starred: boolean;
  content?: string;
  size?: string;
  url?: string;
}

const typeIcons = {
  folder: FolderOpen,
  note: FileText,
  doc: FileType,
  image: Image,
  audio: Music,
  video: Video,
  pdf: FileText,
  code: FileCode,
  excel: FileSpreadsheet,
  word: FileType,
  ppt: FileType,
  html: FileCode,
};

const typeColors: Record<string, string> = {
  folder: "oklch(var(--brand-500))",
  note: "oklch(var(--success-500))",
  doc: "oklch(var(--warning-500))",
  image: "oklch(var(--danger-500))",
  audio: "oklch(var(--info-500))",
  video: "oklch(var(--danger-700))",
  pdf: "oklch(var(--danger-500))",
  code: "oklch(var(--brand-500))",
  excel: "oklch(var(--success-500))",
  word: "oklch(var(--brand-500))",
  ppt: "oklch(var(--danger-500))",
  html: "oklch(var(--danger-700))",
};

const typeLabels: Record<string, string> = {
  folder: "文件夹", note: "笔记", doc: "文档", image: "图片", audio: "音频",
  video: "视频", pdf: "PDF", code: "代码", excel: "表格", word: "文档", ppt: "演示", html: "网页",
};

function getFileTypeFromName(name: string): VaultItem["type"] {
  const lower = name.toLowerCase();
  if (lower.endsWith(".mp3") || lower.endsWith(".wav") || lower.endsWith(".ogg") || lower.endsWith(".flac")) return "audio";
  if (lower.endsWith(".mp4") || lower.endsWith(".webm") || lower.endsWith(".mov") || lower.endsWith(".avi")) return "video";
  if (lower.endsWith(".pdf")) return "pdf";
  if (lower.endsWith(".xls") || lower.endsWith(".xlsx") || lower.endsWith(".csv")) return "excel";
  if (lower.endsWith(".doc") || lower.endsWith(".docx")) return "word";
  if (lower.endsWith(".ppt") || lower.endsWith(".pptx")) return "ppt";
  if (lower.endsWith(".html") || lower.endsWith(".htm")) return "html";
  if (lower.endsWith(".md")) return "note";
  if (lower.endsWith(".txt")) return "note";
  if (lower.endsWith(".js") || lower.endsWith(".ts") || lower.endsWith(".jsx") || lower.endsWith(".tsx") || lower.endsWith(".py") || lower.endsWith(".java") || lower.endsWith(".rs") || lower.endsWith(".go") || lower.endsWith(".sql") || lower.endsWith(".json") || lower.endsWith(".xml") || lower.endsWith(".yml") || lower.endsWith(".yaml") || lower.endsWith(".css") || lower.endsWith(".scss") || lower.endsWith(".pom")) return "code";
  if (lower.endsWith(".png") || lower.endsWith(".jpg") || lower.endsWith(".jpeg") || lower.endsWith(".gif") || lower.endsWith(".webp") || lower.endsWith(".svg")) return "image";
  return "doc";
}

const demoItems: VaultItem[] = [
  { id: "1", name: "项目文档", type: "folder", updatedAt: "2026-07-01", tags: ["工作"], starred: true, size: "12 MB" },
  { id: "2", name: "会议纪要.md", type: "note", updatedAt: "2026-07-02", tags: ["会议"], starred: false, content: "# 产品周会\n\n## 议题\n1. UI 重构进度 review\n2. 插件化架构方案\n3. Q3 路线图\n\n## 决议\n- 下周完成 Dashboard 改版\n- 引入 Tauri v2 插件系统" },
  { id: "3", name: "设计规范.pdf", type: "pdf", updatedAt: "2026-06-28", tags: ["设计"], starred: true, size: "4.5 MB" },
  { id: "4", name: "产品截图.png", type: "image", updatedAt: "2026-06-30", tags: ["素材"], starred: false, size: "2.1 MB" },
  { id: "5", name: "用户访谈录音.mp3", type: "audio", updatedAt: "2026-06-25", tags: ["调研"], starred: false, size: "18 MB" },
  { id: "6", name: "演示视频.mp4", type: "video", updatedAt: "2026-07-03", tags: ["演示"], starred: false, size: "156 MB" },
  { id: "7", name: "Main.java", type: "code", updatedAt: "2026-07-02", tags: ["代码"], starred: false, content: "public class Main {\n  public static void main(String[] args) {\n    System.out.println(\"Hello, feiyunDesk!\");\n  }\n}" },
  { id: "8", name: "数据分析.xlsx", type: "excel", updatedAt: "2026-06-20", tags: ["数据"], starred: true, size: "1.2 MB" },
  { id: "9", name: "index.html", type: "html", updatedAt: "2026-07-01", tags: ["前端"], starred: false, content: "<!DOCTYPE html>\n<html>\n<head><title>Demo</title></head>\n<body>\n  <h1>Hello World</h1>\n</body>\n</html>" },
];

const allTags = ["全部", "工作", "会议", "设计", "素材", "调研", "演示", "代码", "数据", "前端"];

export function VaultPage() {
  const [search, setSearch] = useState("");
  const [activeTag, setActiveTag] = useState("全部");
  const [items, setItems] = useState<VaultItem[]>(demoItems);
  const [createOpen, setCreateOpen] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createType, setCreateType] = useState<VaultItem["type"]>("note");
  const [previewItem, setPreviewItem] = useState<VaultItem | null>(null);
  const [editContent, setEditContent] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [playingAudio, setPlayingAudio] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { addUpload, updateUpload } = useTaskStore();

  const toggleStar = useCallback((id: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, starred: !item.starred } : item))
    );
  }, []);

  const handleCreate = () => {
    if (!createName.trim()) return;
    const newItem: VaultItem = {
      id: Date.now().toString(),
      name: createType === "folder" ? createName.trim() : createName.trim().endsWith(".md") ? createName.trim() : `${createName.trim()}.md`,
      type: createType,
      updatedAt: new Date().toISOString().slice(0, 10),
      tags: [activeTag === "全部" ? "工作" : activeTag],
      starred: false,
      content: createType === "note" ? "# 新笔记\n\n开始写作..." : undefined,
    };
    setItems((prev) => [newItem, ...prev]);
    setCreateName("");
    setCreateOpen(false);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file) => {
      const uploadId = `upload-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const type = getFileTypeFromName(file.name);
      const dateStr = new Date().toISOString().slice(0, 10);

      addUpload({
        id: uploadId,
        name: file.name,
        size: file.size,
        progress: 0,
        speed: "0 MB/s",
        status: "uploading",
      });

      // 模拟上传进度
      let progress = 0;
      const interval = window.setInterval(() => {
        progress += Math.random() * 15 + 5;
        if (progress >= 100) {
          progress = 100;
          window.clearInterval(interval);
          updateUpload(uploadId, { progress: 100, status: "completed", speed: "0 MB/s" });

          // 上传完成后添加到知识库
          const reader = new FileReader();
          if (type === "note" || type === "code" || type === "html") {
            reader.onload = () => {
              const content = reader.result as string;
              setItems((prev) => [{
                id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                name: file.name,
                type,
                updatedAt: dateStr,
                tags: [activeTag === "全部" ? "工作" : activeTag],
                starred: false,
                size: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
                content,
              }, ...prev]);
            };
            reader.readAsText(file);
          } else {
            setItems((prev) => [{
              id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
              name: file.name,
              type,
              updatedAt: dateStr,
              tags: [activeTag === "全部" ? "工作" : activeTag],
              starred: false,
              size: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
              url: URL.createObjectURL(file),
            }, ...prev]);
          }
        } else {
          const speed = `${(Math.random() * 2 + 0.1).toFixed(1)} MB/s`;
          updateUpload(uploadId, { progress, speed, status: "uploading" });
        }
      }, 300);
    });

    // 清空 input 以便重复选择相同文件
    e.target.value = "";
  };

  const openPreview = (item: VaultItem) => {
    setPreviewItem(item);
    setEditContent(item.content ?? "");
    setIsEditing(false);
    setPlayingAudio(false);
  };

  const saveContent = () => {
    if (!previewItem) return;
    setItems((prev) =>
      prev.map((item) => (item.id === previewItem.id ? { ...item, content: editContent } : item))
    );
    setPreviewItem((prev) => (prev ? { ...prev, content: editContent } : prev));
    setIsEditing(false);
  };

  const deleteItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
    if (previewItem?.id === id) setPreviewItem(null);
  };

  const filtered = items.filter((item) => {
    const matchSearch = item.name.toLowerCase().includes(search.toLowerCase());
    const matchTag = activeTag === "全部" || item.tags.includes(activeTag);
    return matchSearch && matchTag;
  });

  return (
    <div className="flex flex-col h-full p-5">
      {/* 标题 + 搜索 */}
      <div className="flex items-center justify-between mb-5 gap-4">
        <div>
          <h2 className="text-[18px] font-semibold tracking-tight" style={{ color: "var(--text-primary)" }}>知识库</h2>
          <p className="text-[12px] mt-0.5" style={{ color: "var(--text-muted)" }}>管理笔记、文档与素材资源</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-2 rounded-full border" style={{ borderColor: "var(--border-subtle)", background: "var(--surface-overlay)" }}>
            <Search size={15} style={{ color: "var(--text-muted)" }} />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="搜索资源..." className="bg-transparent outline-none text-[13px] w-32" style={{ color: "var(--text-secondary)" }} />
            {search && <button onClick={() => setSearch("")} className="text-text-muted hover:text-text-secondary"><X size={13} /></button>}
          </div>
          <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-1.5 px-3 py-2 rounded-full text-[13px] font-medium transition-opacity hover:opacity-90 border" style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}>
            <Upload size={14} />
            上传
          </button>
          <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleFileSelect} />
          <button onClick={() => setCreateOpen(true)} className="flex items-center gap-1.5 px-3 py-2 rounded-full text-[13px] font-medium text-white transition-opacity hover:opacity-90" style={{ background: "var(--color-primary)" }}>
            <Plus size={14} />
            新建
          </button>
        </div>
      </div>

      {/* 标签 */}
      <div className="flex items-center gap-2 mb-4">
        {allTags.map((tag) => (
          <button
            key={tag}
            onClick={() => setActiveTag(tag)}
            className="px-3 py-1 rounded-full text-[12px] transition-all font-medium"
            style={{
              color: activeTag === tag ? "#fff" : "var(--text-secondary)",
              background: activeTag === tag ? "var(--color-primary)" : "var(--surface-overlay)",
            }}
          >
            {tag}
          </button>
        ))}
      </div>

      {/* 资源卡片网格 */}
      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3" style={{ color: "var(--text-muted)" }}>
            <Search size={40} />
            <span className="text-[14px]">未找到匹配的资源</span>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            {filtered.map((item) => {
              const Icon = typeIcons[item.type] ?? File;
              const color = typeColors[item.type];
              return (
                <div
                  key={item.id}
                  className="group relative flex flex-col gap-3 p-4 rounded-2xl border border-border-subtle bg-bg-card shadow-sm text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-xl cursor-pointer overflow-hidden"
                  onClick={() => openPreview(item)}
                >
                  {/* 顶部彩色条 */}
                  <div className="absolute top-0 left-4 right-4 h-[2px] rounded-full opacity-0 group-hover:opacity-100 transition-opacity" style={{ background: color }} />
                  {/* 光晕 */}
                  <div className="absolute -top-6 -right-6 w-16 h-16 rounded-full opacity-0 group-hover:opacity-15 transition-opacity blur-2xl" style={{ background: color }} />

                  <div className="flex items-start justify-between">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110" style={{ background: color }}>
                      <Icon size={20} className="text-white" />
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); toggleStar(item.id); }}
                      className="opacity-0 group-hover:opacity-100 transition-opacity p-1"
                    >
                      <Star size={14} style={{ color: item.starred ? color : "var(--text-muted)", fill: item.starred ? color : "none" }} />
                    </button>
                  </div>

                  <div>
                    <span className="text-[13px] font-semibold block truncate" style={{ color: "var(--text-primary)" }}>{item.name}</span>
                    <span className="text-[11px] mt-1 block line-clamp-2" style={{ color: "var(--text-muted)" }}>
                      {item.type === "note" || item.type === "code" || item.type === "html"
                        ? (item.content?.slice(0, 60).replace(/#/g, "").trim() + "...")
                        : `${typeLabels[item.type] ?? item.type} · ${item.size ?? "—"}`}
                    </span>
                  </div>

                  <div className="flex items-center justify-between mt-auto pt-2">
                    <div className="flex items-center gap-1">
                      {item.tags.map((t) => (
                        <span key={t} className="text-[10px] px-1.5 py-0.5 rounded-full" style={{ background: "var(--surface-elevated)", color: "var(--text-muted)" }}>{t}</span>
                      ))}
                    </div>
                    <span className="text-[10px] flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
                      <Clock size={9} />
                      {item.updatedAt}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 新建弹窗 */}
      {createOpen && (
        <Modal title="新建资源" onClose={() => setCreateOpen(false)}>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>类型</label>
              <div className="flex gap-2">
                {(["note", "folder"] as const).map((t) => (
                  <button key={t} onClick={() => setCreateType(t)} className="px-3 py-1.5 rounded-lg text-[13px] transition-all border" style={{ color: createType === t ? "#fff" : "var(--text-secondary)", background: createType === t ? "var(--color-primary)" : "var(--surface-overlay)", borderColor: createType === t ? "var(--color-primary)" : "var(--border-subtle)" }}>
                    {t === "note" ? "笔记" : "文件夹"}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>名称</label>
              <input type="text" value={createName} onChange={(e) => setCreateName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleCreate()} placeholder={createType === "note" ? "输入笔记名称..." : "输入文件夹名称..."} className="w-full px-3 py-2 rounded-lg text-[13px] border bg-transparent outline-none" style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }} autoFocus />
            </div>
            <button onClick={handleCreate} disabled={!createName.trim()} className="w-full py-2.5 rounded-lg text-[13px] font-medium text-white transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-40" style={{ background: "var(--color-primary)" }}>
              创建
            </button>
          </div>
        </Modal>
      )}

      {/* 预览弹窗 */}
      {previewItem && (
        <Modal title={previewItem.name} onClose={() => setPreviewItem(null)}>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 text-[11px]" style={{ color: "var(--text-muted)" }}>
                <span className="flex items-center gap-1"><Tag size={10} /> {previewItem.tags.join(", ")}</span>
                <span className="flex items-center gap-1"><Clock size={10} /> {previewItem.updatedAt}</span>
                {previewItem.size && <span>{previewItem.size}</span>}
              </div>
              <div className="flex items-center gap-1">
                {(previewItem.type === "note" || previewItem.type === "code" || previewItem.type === "html") && (
                  <button
                    onClick={() => isEditing ? saveContent() : setIsEditing(true)}
                    className="flex items-center gap-1 px-2 py-1 rounded text-[11px] transition-colors"
                    style={{ background: "var(--surface-elevated)", color: "var(--text-secondary)" }}
                  >
                    {isEditing ? <><Save size={10} /> 保存</> : <><Edit3 size={10} /> 编辑</>}
                  </button>
                )}
                <button
                  onClick={() => deleteItem(previewItem.id)}
                  className="flex items-center gap-1 px-2 py-1 rounded text-[11px] transition-colors hover:bg-red-500/10"
                  style={{ color: "var(--text-muted)" }}
                >
                  <Trash2 size={10} />
                  删除
                </button>
              </div>
            </div>

            {previewItem.type === "note" ? (
              <div className="space-y-2">
                {isEditing ? (
                  <textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    rows={16}
                    className="w-full px-3 py-2 rounded-lg text-[13px] border bg-transparent outline-none resize-none font-mono"
                    style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
                  />
                ) : (
                  <div className="p-4 rounded-xl space-y-1" style={{ background: "var(--surface-overlay)" }}>
                    {previewItem.content?.split("\n").map((line, i) => (
                      <div key={i} className="text-[13px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                        {line.startsWith("# ") ? <span className="text-[18px] font-bold" style={{ color: "var(--text-primary)" }}>{line.replace("# ", "")}</span> :
                          line.startsWith("## ") ? <span className="text-[15px] font-semibold" style={{ color: "var(--text-primary)" }}>{line.replace("## ", "")}</span> :
                          line.startsWith("- ") ? <span className="flex gap-2"><span style={{ color: "var(--color-primary)" }}>•</span>{line.replace("- ", "")}</span> :
                          line.startsWith("1. ") || line.startsWith("2. ") || line.startsWith("3. ") ? <span className="flex gap-2"><span style={{ color: "var(--color-primary)" }}>{line.split(".")[0]}.</span>{line.substring(line.indexOf(".") + 2)}</span> :
                          line}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : previewItem.type === "code" || previewItem.type === "html" ? (
              <div className="space-y-2">
                {isEditing ? (
                  <textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    rows={16}
                    className="w-full px-3 py-2 rounded-lg text-[12px] border bg-transparent outline-none resize-none font-mono"
                    style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
                  />
                ) : (
                  <pre className="p-4 rounded-xl text-[12px] font-mono overflow-auto leading-relaxed" style={{ background: "var(--surface-overlay)", color: "var(--text-secondary)" }}>{previewItem.content}</pre>
                )}
              </div>
            ) : previewItem.type === "image" ? (
              <div className="p-4 rounded-xl flex items-center justify-center" style={{ background: "var(--surface-overlay)", minHeight: 200 }}>
                <div className="text-center space-y-2">
                  <Image size={48} style={{ color: "var(--color-primary)" }} />
                  <span className="text-[13px]" style={{ color: "var(--text-secondary)" }}>图片预览</span>
                  <span className="text-[11px] block" style={{ color: "var(--text-muted)" }}>{previewItem.name}</span>
                </div>
              </div>
            ) : previewItem.type === "audio" ? (
              <div className="p-6 rounded-xl flex flex-col items-center gap-4" style={{ background: "var(--surface-overlay)" }}>
                <Music size={48} style={{ color: "var(--color-primary)" }} />
                <span className="text-[14px] font-medium" style={{ color: "var(--text-primary)" }}>{previewItem.name}</span>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setPlayingAudio(!playingAudio)}
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white"
                    style={{ background: "var(--color-primary)" }}
                  >
                    {playingAudio ? <Pause size={18} /> : <Play size={18} />}
                  </button>
                  <span className="text-[12px]" style={{ color: "var(--text-muted)" }}>{playingAudio ? "播放中..." : "点击播放"}</span>
                </div>
                {previewItem.url && (
                  <audio controls className="w-full" src={previewItem.url} autoPlay={playingAudio} />
                )}
              </div>
            ) : previewItem.type === "video" ? (
              <div className="rounded-xl overflow-hidden" style={{ background: "var(--surface-overlay)" }}>
                {previewItem.url ? (
                  <video controls className="w-full max-h-[60vh]" src={previewItem.url} />
                ) : (
                  <div className="p-6 flex flex-col items-center gap-3">
                    <Video size={48} style={{ color: "var(--color-primary)" }} />
                    <span className="text-[13px]" style={{ color: "var(--text-secondary)" }}>视频预览</span>
                  </div>
                )}
              </div>
            ) : previewItem.type === "pdf" ? (
              <div className="rounded-xl overflow-hidden" style={{ background: "var(--surface-overlay)", minHeight: 400 }}>
                {previewItem.url ? (
                  <iframe src={previewItem.url} className="w-full h-[60vh] border-0" title={previewItem.name} />
                ) : (
                  <div className="p-6 flex flex-col items-center gap-3">
                    <FileText size={48} style={{ color: "var(--color-primary)" }} />
                    <span className="text-[13px]" style={{ color: "var(--text-secondary)" }}>PDF 预览</span>
                    <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>{previewItem.name}</span>
                  </div>
                )}
              </div>
            ) : previewItem.type === "excel" || previewItem.type === "word" || previewItem.type === "ppt" ? (
              <div className="p-6 rounded-xl flex flex-col items-center gap-3" style={{ background: "var(--surface-overlay)" }}>
                <FileSpreadsheet size={48} style={{ color: "var(--color-primary)" }} />
                <span className="text-[14px] font-medium" style={{ color: "var(--text-primary)" }}>{typeLabels[previewItem.type]} 文件</span>
                <span className="text-[12px]" style={{ color: "var(--text-secondary)" }}>{previewItem.name}</span>
                <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>暂不支持在线预览，请下载后查看</span>
              </div>
            ) : (
              <div className="p-6 rounded-xl flex items-center justify-center" style={{ background: "var(--surface-overlay)" }}>
                <div className="text-center space-y-2">
                  <Eye size={40} style={{ color: "var(--color-primary)" }} />
                  <span className="text-[13px]" style={{ color: "var(--text-secondary)" }}>{typeLabels[previewItem.type] ?? "文件"}</span>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0" style={{ background: "oklch(0% 0 0 / 0.3)" }} />
      <div className="relative z-10 w-[600px] max-w-[94vw] max-h-[88vh] flex flex-col glass-modal" onClick={(e) => e.stopPropagation()}>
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
