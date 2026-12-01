import { useState, useEffect } from "react";

export function Clock() {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    // 立即设置一次，确保挂载时就是最新时间
    setNow(new Date());

    // 每秒强制刷新
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");

  const dateStr = now.toLocaleDateString("zh-CN", {
    month: "long",
    day: "numeric",
  });
  const weekStr = now.toLocaleDateString("zh-CN", { weekday: "long" });

  return (
    <div className="select-none flex flex-col items-end">
      <div className="flex items-center gap-1">
        {/* 时十位 */}
        <DigitBox value={hours[0]} />
        {/* 时个位 */}
        <DigitBox value={hours[1]} />
        {/* 冒号 */}
        <BlinkColon />
        {/* 分十位 */}
        <DigitBox value={minutes[0]} />
        {/* 分个位 */}
        <DigitBox value={minutes[1]} />
      </div>
      <div className="mt-2 flex items-center gap-2">
        <span className="text-[12px]" style={{ color: "var(--text-secondary)" }}>
          {dateStr}
        </span>
        <span
          className="text-[11px] px-1.5 py-0.5"
          style={{
            color: "var(--text-muted)",
            background: "var(--surface-overlay)",
            borderRadius: "var(--radius-sm)",
          }}
        >
          {weekStr}
        </span>
      </div>
    </div>
  );
}

function DigitBox({ value }: { value: string }) {
  return (
    <div
      className="flex items-center justify-center font-mono text-[32px] font-semibold"
      style={{
        width: 48,
        height: 64,
        color: "var(--text-primary)",
        background: "oklch(from var(--surface-overlay) l c h / 0.7)",
        borderRadius: "var(--radius)",
        border: "1px solid oklch(from var(--border-subtle) l c h / 0.5)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
      }}
    >
      {value}
    </div>
  );
}

function BlinkColon() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = setInterval(() => setVisible((v) => !v), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <span
      className="font-mono text-[28px] font-light self-center mx-1 transition-opacity duration-300"
      style={{ color: "var(--text-muted)", opacity: visible ? 1 : 0.2 }}
    >
      :
    </span>
  );
}
