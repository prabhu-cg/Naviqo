/** Single source of truth for what each plan includes. V1.0 and V1.1 ship only the Free plan. */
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
  healthReports: 'pro',
  aiReview: 'pro',
  urlAnalysis: 'pro',
  codeExport: 'pro',
} as const satisfies Record<string, Plan>;

export type Feature = keyof typeof FEATURES;

export const hasFeature = (feature: Feature, plan: Plan = CURRENT_PLAN) => plan === 'pro' || FEATURES[feature] === 'free';

/** V1.1 raised the free limit from 3 so a project can hold several complete looks. */
export const FREE_VARIATION_LIMIT = 12;

export const variationLimit = (plan: Plan = CURRENT_PLAN) => (hasFeature('unlimitedVariations', plan) ? Infinity : FREE_VARIATION_LIMIT);
