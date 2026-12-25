export const BUSINESS_RULES = {
  maxActiveCompetitions: 1,
  eventTemplateCount: 5,
  votingModes: ['paid'] as const,
  organizerCommercialModels: ['fixed_subscription', 'revenue_share'] as const,
  resultVisibility: ['live', 'hidden'] as const,
} as const;
