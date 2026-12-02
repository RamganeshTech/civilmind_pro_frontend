import { AlertCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

interface NoticeProps {
  // tone: 'danger' | 'info';
    tone: 'danger' | 'info' | 'warn';

  title: string;
  children?: ReactNode;
}


export const Notice: React.FC<NoticeProps> = ({ tone, title, children }) => (
  <div
    role={tone === 'danger' ? 'alert' : 'status'}
    className={cn(
      'flex items-start gap-3 rounded-xl border px-4 py-3 text-sm',
      tone === 'danger'
        ? 'border-danger/30 bg-danger/10 text-danger'
        : tone === 'warn' 
        ? 'border-amber-300 bg-amber-50 text-amber-700'
        : 'border-border bg-surface-hover text-body'
    )}
  >
    <AlertCircle className="mt-0.5 size-4 shrink-0" />
    <div className="flex min-w-0 flex-col gap-2">
      <p className="font-medium">{title}</p>
      {children}
    </div>
  </div>
);