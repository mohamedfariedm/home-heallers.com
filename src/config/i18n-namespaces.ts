/** One JSON file per page/area under public/locales/{en,ar}/{namespace}.json */
export const I18N_NAMESPACES = [
  'common',
  'menu',
  'onboarding-screens',
  'app-analytics',
  'insights',
  'attachments',
  'statistics',
  'highlights',
  'settings',
  'reservations',
  'b2b-invoices',
  'center-account',
  'blogs',
  'faqs',
  'client-review',
  'campaigns',
  'referrals',
  'offers-popups',
  'personal-coupons',
  'pages',
  'tables',
  'forms',
] as const;

export type I18nNamespace = (typeof I18N_NAMESPACES)[number];
