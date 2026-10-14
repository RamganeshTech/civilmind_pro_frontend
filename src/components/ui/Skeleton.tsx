import type { HTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

export const Skeleton: React.FC<HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => (
  <div
    aria-hidden="true"
    className={cn('animate-pulse rounded-md bg-border/70', className)}
    {...props}
  />
);