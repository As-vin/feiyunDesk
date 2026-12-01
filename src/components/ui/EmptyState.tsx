import { FolderOpen } from "lucide-react";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title?: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({
  icon,
  title = "暂无数据",
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="empty-state">
      {icon || <FolderOpen size={40} className="text-text-muted opacity-50" />}
      <div className="text-sm font-medium text-text-secondary">{title}</div>
      {description && (
        <div className="text-xs text-text-muted">{description}</div>
      )}
      {action}
    </div>
  );
}
