import { useState, useRef, useEffect } from "react";
import { Send, X } from "lucide-react";

interface AiFabProps {
  open: boolean;
  onClose: () => void;
}

interface Message {
  id: number;
  role: "ai" | "user";
  text: string;
}

export function AiFab({ open, onClose }: AiFabProps) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    { id: 1, role: "ai", text: "你好！我是飞云 AI 助手，有什么可以帮你的？" },
  ]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = () => {
    if (!input.trim()) return;
    const userMsg: Message = { id: Date.now(), role: "user", text: input.trim() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");

    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "ai",
          text:
            "收到你的消息：「" +
            userMsg.text +
            "」。这是一个演示回复，完整 AI 功能将在后续版本接入大模型接口。",
        },
      ]);
    }, 800);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0" style={{ background: "oklch(0% 0 0 / 0.25)" }} />
      <div
        className="relative z-10 flex flex-col glass-modal"
        style={{ width: 420, height: 560, maxWidth: "90vw", maxHeight: "80vh" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 头部 */}
        <div
          className="flex items-center justify-between px-4 py-3 shrink-0 border-b"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <span className="text-[14px] font-medium" style={{ color: "var(--text-primary)" }}>
            AI 助手
          </span>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded text-text-secondary hover:text-text-primary hover:bg-surface-overlay transition-all duration-150"
          >
            <X size={16} />
          </button>
        </div>

        {/* 消息列表 */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-4 space-y-4"
        >
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <span
                className="text-[13px] leading-relaxed max-w-[85%] px-3 py-2 rounded"
                style={{
                  color:
                    msg.role === "user" ? "var(--text-primary)" : "var(--text-secondary)",
                  background:
                    msg.role === "user" ? "var(--surface-overlay)" : "transparent",
                }}
              >
                {msg.text}
              </span>
            </div>
          ))}
        </div>

        {/* 输入区 */}
        <div
          className="shrink-0 flex items-center gap-2 px-3 py-2.5 border-t"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            placeholder="输入消息..."
            className="flex-1 bg-transparent text-[13px] outline-none px-1"
            style={{ color: "var(--text-secondary)" }}
          />
          <button
            onClick={sendMessage}
            className="p-1.5 rounded transition-opacity hover:opacity-80"
            style={{ color: "var(--color-primary)" }}
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
