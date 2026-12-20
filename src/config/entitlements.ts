/** Single source of truth for what each plan includes. */
export type Plan = 'free' | 'pro';

export const CURRENT_PLAN: Plan = 'free';

export const FEATURES = {
  allPatterns: 'free',
  editors: 'free',
  preview: 'free',
  basicThemes: 'free',
  basicRecommendations: 'free',
  basicAccessibility: 'free',
  jsonTransfer: 'free',
  localPersistence: 'free',
  unlimitedVariations: 'pro',
  advancedRecommendations: 'pro',
  advancedStyling: 'free',
  megaBuilder: 'free',
  mediaLibrary: 'free',
  fullAccessibilityAudit: 'free',
  // V2.0
  designTokenFiles: 'free',
  projectOrganisation: 'free',
  healthReports: 'pro',
  codeExport: 'pro',
  advancedTemplates: 'pro',
  customTemplates: 'pro',
  designSystems: 'pro',
  versionHistory: 'pro',
  // Not built yet. They need accounts, a database and billing (V2.0 phase 2).
  aiReview: 'pro',
  urlAnalysis: 'pro',
  sharePreviews: 'pro',
} as const satisfies Record<string, Plan>;

export type Feature = keyof typeof FEATURES;

/**
 * Until accounts and billing exist there is no way to buy Pro, so the Pro features that run entirely in the
 * browser are open to everyone. This is a product decision, not a security control: anything checked only in
 * the browser can be bypassed, so paid features will need server-side checks before Pro is sold.
 * Remove a feature from this list (or empty the list) to lock it again.
 */
export const PRO_PREVIEW: readonly Feature[] = [
  'codeExport', 'advancedTemplates', 'customTemplates', 'designSystems', 'versionHistory', 'healthReports',
];

export const isProPreview = (feature: Feature) => FEATURES[feature] === 'pro' && PRO_PREVIEW.includes(feature);

export const hasFeature = (feature: Feature, plan: Plan = CURRENT_PLAN) =>
  plan === 'pro' || FEATURES[feature] === 'free' || PRO_PREVIEW.includes(feature);

/** V1.1 raised the free limit from 3 so a project can hold several complete looks. */
export const FREE_VARIATION_LIMIT = 12;

export const variationLimit = (plan: Plan = CURRENT_PLAN) => (hasFeature('unlimitedVariations', plan) ? Infinity : FREE_VARIATION_LIMIT);
