export const API_ROUTES = {
  AUTH: { LOGIN: '/auth/login/', SESSION: '/auth/session/' },
  WORK: { WORKSPACE: '/work/', CHANGES: '/work/changes/' },
  SUBSCRIPTIONS: { LIST: '/subscriptions/', CHANGES: '/subscriptions/changes/' },
  FINANCE: { LEDGER: '/finance/', CHANGES: '/finance/changes/' },
} as const;
