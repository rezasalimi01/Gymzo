import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface PageHeaderProps {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  action?: ReactNode;
}

export function PageHeader({ icon: Icon, title, subtitle, badge, action }: PageHeaderProps) {
  return (
    <header className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border"
          style={{
            background: 'var(--accent-soft)',
            borderColor: 'var(--accent-border)',
            color: 'var(--accent-text)',
          }}
        >
          <Icon className="h-5 w-5 stroke-[2.1]" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-[21px] font-bold leading-snug text-[var(--text)] sm:text-2xl">
              {title}
            </h1>
            {badge}
          </div>
          {subtitle && (
            <p className="mt-0.5 truncate text-xs leading-relaxed text-[var(--muted)]">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}
