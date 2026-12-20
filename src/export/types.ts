/** Code export: what the user asks for, and what comes back. */
export const EXPORT_FORMATS = ['html', 'react', 'json'] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];

export const EXPORT_FORMAT_LABELS: Record<ExportFormat, string> = {
  html: 'HTML, CSS and JavaScript',
  react: 'React components (TypeScript)',
  json: 'Structured JSON',
};

export const CSS_APPROACHES = ['variables', 'static'] as const;
export type CssApproach = (typeof CSS_APPROACHES)[number];

export const ICON_STRATEGIES = ['inline-svg', 'none'] as const;
export type IconStrategy = (typeof ICON_STRATEGIES)[number];

export interface ExportOptions {
  format: ExportFormat;
  /** A saved variation to export, or null for the project's current design. */
  variationId: string | null;
  /** Include the pattern chosen for wide screens (horizontal, mega menu or sidebar). */
  desktop: boolean;
  /** Include the phone navigation (drawer, full screen or accordion). */
  mobile: boolean;
  /** `variables` keeps design tokens as CSS custom properties so the theme can be changed later; `static` writes the values in. */
  css: CssApproach;
  /** `inline-svg` embeds only the icons the navigation uses; `none` leaves icons out. */
  icons: IconStrategy;
}

export const DEFAULT_EXPORT_OPTIONS: ExportOptions = {
  format: 'html', variationId: null, desktop: true, mobile: true, css: 'variables', icons: 'inline-svg',
};

export interface ExportFile {
  /** Forward-slash path inside the download, with no leading slash. */
  path: string;
  content: string | Uint8Array;
}

export interface ExportIssue {
  severity: 'error' | 'warning';
  file: string;
  message: string;
}

export interface ExportResult {
  options: ExportOptions;
  /** Folder name used inside the ZIP. */
  folder: string;
  files: ExportFile[];
  /** Problems found by validating the generated files. Errors block the download. */
  issues: ExportIssue[];
}
