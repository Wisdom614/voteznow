import type { EventTemplateKey } from '@/types/domain';

export function TemplateScope({
  template = 'royal',
  className,
  children,
}: {
  template?: EventTemplateKey | null;
  className?: string;
  children: React.ReactNode;
}) {
  const safeTemplate: EventTemplateKey = template ?? 'royal';
  const classes = className ? `tpl-scope ${className}` : 'tpl-scope';
  return (
    <div data-template={safeTemplate} className={classes}>
      {children}
    </div>
  );
}
