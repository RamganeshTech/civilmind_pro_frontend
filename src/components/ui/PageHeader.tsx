// import type { ComponentType, ReactNode } from 'react';
// import type { LucideProps } from 'lucide-react';

// interface PageHeaderProps {
//   /** Used by the parent <section aria-labelledby> */
//   id?: string;
//   icon: ComponentType<LucideProps>;
//   title: string;
//   description?: string;
//   action?: ReactNode;
// }

// export const PageHeader: React.FC<PageHeaderProps> = ({
//   id,
//   icon: Icon,
//   title,
//   description,
//   action,
// }) => (
//   <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
//     <div className="flex min-w-0 items-start gap-3">
//       <span
//         aria-hidden="true"
//         className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-text shadow-sm sm:size-11"
//       >
//         <Icon className="size-5" />
//       </span>
//       <div className="min-w-0">
//         <h2 id={id} className="text-lg font-semibold text-heading sm:text-xl">
//           {title}
//         </h2>
//         {description && <p className="text-sm text-muted">{description}</p>}
//       </div>
//     </div>
//     {action && <div className="w-full shrink-0 sm:w-auto">{action}</div>}
//   </header>
// );



import type { ComponentType, ReactNode } from 'react';
import type { LucideProps } from 'lucide-react';

interface PageHeaderProps {
  /** Used by the parent <section aria-labelledby> */
  id?: string;
  icon: ComponentType<LucideProps>;
  title: string;
  description?: string;
  action?: ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  id,
  icon: Icon,
  title,
  description,
  action,
}) => (
  <header className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
    <div className="flex min-w-0 items-start gap-3">
      <span
        aria-hidden="true"
        className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-text shadow-sm sm:size-11"
      >
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <h2 id={id} className="text-lg font-semibold text-heading sm:text-xl">
          {title}
        </h2>
        {description && <p className="text-sm font-medium text-muted">{description}</p>}
      </div>
    </div>
    {action && <div className="w-full shrink-0 sm:w-auto">{action}</div>}
  </header>
);