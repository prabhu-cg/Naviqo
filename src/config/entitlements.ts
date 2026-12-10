/** Single source of truth for what each plan includes. V1.0 ships only the Free plan. */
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
  advancedStyling: 'pro',
  healthReports: 'pro',
  aiReview: 'pro',
  urlAnalysis: 'pro',
  codeExport: 'pro',
} as const satisfies Record<string, Plan>;

export type Feature = keyof typeof FEATURES;

export const hasFeature = (feature: Feature, plan: Plan = CURRENT_PLAN) => plan === 'pro' || FEATURES[feature] === 'free';

export const variationLimit = (plan: Plan = CURRENT_PLAN) => (hasFeature('unlimitedVariations', plan) ? Infinity : 3);
