import { useState } from "react";
import { Plus, Check } from "lucide-react";

interface Todo {
  id: string;
  text: string;
  done: boolean;
}

const initialTodos: Todo[] = [
  { id: "1", text: "完成飞云工作台 UI 重构", done: false },
  { id: "2", text: "评审插件化架构文档", done: false },
  { id: "3", text: "优化 Rust 侧系统监控接口", done: true },
  { id: "4", text: "更新数据模型设计", done: false },
];

export function TodoList() {
  const [todos, setTodos] = useState<Todo[]>(initialTodos);
  const [input, setInput] = useState("");
  const [focusInput, setFocusInput] = useState(false);

  const toggleTodo = (id: string) => {
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  };

  const addTodo = () => {
    if (!input.trim()) return;
    setTodos((prev) => [
      { id: Date.now().toString(), text: input.trim(), done: false },
      ...prev,
    ]);
    setInput("");
  };

  const doneCount = todos.filter((t) => t.done).length;

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div
            className="w-1 h-4 rounded-full"
            style={{ background: "var(--color-primary)" }}
          />
          <span className="text-[14px] font-medium" style={{ color: "var(--text-primary)" }}>
            待办事项
          </span>
        </div>
        <span className="text-[11px] font-mono" style={{ color: "var(--text-muted)" }}>
          {doneCount}/{todos.length}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto space-y-1">
        {todos.map((todo) => (
          <button
            key={todo.id}
            onClick={() => toggleTodo(todo.id)}
            className={`todo-row ${todo.done ? "done-todo" : "active-todo"}`}
          >
            <div className={`todo-check ${todo.done ? "checked" : ""}`}>
              {todo.done && <Check size={10} className="text-white" />}
            </div>
            <span
              className="text-[13px] truncate"
              style={{
                color: todo.done ? "var(--text-muted)" : "var(--text-secondary)",
                textDecoration: todo.done ? "line-through" : "none",
                textDecorationColor: "var(--border-subtle)",
                transition: "all 0.2s ease-out",
              }}
            >
              {todo.text}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-4 flex items-center gap-2 relative">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addTodo()}
          onFocus={() => setFocusInput(true)}
          onBlur={() => setFocusInput(false)}
          placeholder="添加新任务..."
          className="flex-1 text-[13px] py-2 px-3 outline-none transition-all duration-300"
          style={{
            color: "var(--text-secondary)",
            background: "var(--surface-overlay)",
            borderRadius: "var(--radius-sm)",
            border: focusInput
              ? "1px solid var(--color-primary)"
              : "1px solid var(--border-subtle)",
          }}
        />
        <button
          onClick={addTodo}
          className="w-8 h-8 flex items-center justify-center transition-all duration-150 hover:scale-105 active:scale-95"
          style={{
            color: "#fff",
            background: "var(--color-primary)",
            borderRadius: "var(--radius-sm)",
          }}
        >
          <Plus size={16} />
        </button>
      </div>
    </div>
  );
}
