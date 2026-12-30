import type { CSSProperties } from 'react';
import type { EventColorPalette, EventTemplateKey } from '@/types/domain';
import { buildCustomPaletteVars } from '@/lib/theme/color-palette';

export function TemplateScope({
  template = 'royal',
  palette,
  className,
  children,
}: {
  template?: EventTemplateKey | null;
  palette?: EventColorPalette | null;
  className?: string;
  children: React.ReactNode;
}) {
  const safeTemplate: EventTemplateKey = template ?? 'royal';
  const classes = className ? `tpl-scope ${className}` : 'tpl-scope';
  const customVars = buildCustomPaletteVars(safeTemplate, palette);
  return (
    <div
      data-template={safeTemplate}
      data-custom-palette={customVars ? 'true' : undefined}
      className={classes}
      style={customVars as CSSProperties | undefined}
    >
      {children}
    </div>
  );
}
