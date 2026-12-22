/**
 * The single source of truth for what is available, in which plan, and when.
 * Edit this file when a release ships; pages and the pricing table follow.
 */
export type Plan = 'free' | 'pro';
export type Status = 'available' | 'preview' | 'soon' | 'planned';

export interface Feature {
  name: string;
  plan: Plan;
  status: Status;
  release: '1.0' | '1.1' | '2.0';
  /** Key in the application's entitlement config, where one exists. */
  entitlement?: string;
}

export const FEATURES: Feature[] = [
  { name: 'All four navigation patterns', plan: 'free', status: 'available', release: '1.0', entitlement: 'allPatterns' },
  { name: 'Form and visual editors', plan: 'free', status: 'available', release: '1.0', entitlement: 'editors' },
  { name: 'Interactive responsive preview', plan: 'free', status: 'available', release: '1.0', entitlement: 'preview' },
  { name: 'Basic themes', plan: 'free', status: 'available', release: '1.0', entitlement: 'basicThemes' },
  { name: 'Twelve saved variations per project', plan: 'free', status: 'available', release: '1.1' },
  { name: 'Basic rule-based recommendations', plan: 'free', status: 'available', release: '1.0', entitlement: 'basicRecommendations' },
  { name: 'Basic accessibility checks', plan: 'free', status: 'available', release: '1.0', entitlement: 'basicAccessibility' },
  { name: 'JSON import and export', plan: 'free', status: 'available', release: '1.0', entitlement: 'jsonTransfer' },
  { name: 'Advanced mega menu builder', plan: 'free', status: 'available', release: '1.1', entitlement: 'megaBuilder' },
  { name: 'Advanced appearance editor and breakpoints', plan: 'free', status: 'available', release: '1.1', entitlement: 'advancedStyling' },
  { name: 'Icon library, image upload and image cards', plan: 'free', status: 'available', release: '1.1', entitlement: 'mediaLibrary' },
  { name: 'Utility bar and scroll-aware headers', plan: 'free', status: 'available', release: '2.0' },
  { name: 'Full accessibility audit', plan: 'free', status: 'available', release: '1.1', entitlement: 'fullAccessibilityAudit' },
  { name: 'Project backup and restore', plan: 'free', status: 'available', release: '1.1' },
  { name: 'Projects saved in your browser', plan: 'free', status: 'available', release: '1.0', entitlement: 'localPersistence' },
  { name: 'Design token files (import and export)', plan: 'free', status: 'available', release: '2.0', entitlement: 'designTokenFiles' },
  { name: 'Project search, tags, duplicate and archive', plan: 'free', status: 'available', release: '2.0', entitlement: 'projectOrganisation' },

  { name: 'More saved variations (fair-use policy)', plan: 'pro', status: 'soon', release: '1.1', entitlement: 'unlimitedVariations' },
  { name: 'Detailed navigation health reports', plan: 'pro', status: 'preview', release: '2.0', entitlement: 'healthReports' },
  { name: 'Advanced navigation recommendations', plan: 'pro', status: 'planned', release: '2.0', entitlement: 'advancedRecommendations' },
  { name: 'Advanced accessibility guidance', plan: 'pro', status: 'planned', release: '2.0' },
  { name: 'Advanced responsive settings', plan: 'pro', status: 'planned', release: '2.0' },
  { name: 'Industry templates', plan: 'pro', status: 'preview', release: '2.0', entitlement: 'advancedTemplates' },
  { name: 'Save and share your own templates', plan: 'pro', status: 'preview', release: '2.0', entitlement: 'customTemplates' },
  { name: 'Saved design systems', plan: 'pro', status: 'preview', release: '2.0', entitlement: 'designSystems' },
  { name: 'HTML, CSS, JavaScript and React export', plan: 'pro', status: 'preview', release: '2.0', entitlement: 'codeExport' },
  { name: 'Version history and restore', plan: 'pro', status: 'preview', release: '2.0', entitlement: 'versionHistory' },
  { name: 'Shareable previews', plan: 'pro', status: 'planned', release: '2.0', entitlement: 'sharePreviews' },
  { name: 'Website URL analysis', plan: 'pro', status: 'planned', release: '2.0', entitlement: 'urlAnalysis' },
];

export const STATUS_LABELS: Record<Status, string> = { available: 'Available', preview: 'Pro preview', soon: 'Coming soon', planned: 'Planned' };

export const statusLabel = (f: Feature) =>
  f.status === 'available' ? `Available in ${f.plan === 'free' ? 'Free' : 'Pro'}`
    : f.status === 'preview' ? 'Pro preview: open to everyone for now'
      : `${STATUS_LABELS[f.status]} in Pro`;
