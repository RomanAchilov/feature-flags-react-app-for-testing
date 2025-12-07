import type { UserContext } from '@/lib/featureFlags'

export type DemoUser = UserContext & {
  displayName: string
}

export const demoUsers: DemoUser[] = [
  {
    id: 'user-001',
    displayName: 'Алиса (Admin)',
    role: 'admin',
    country: 'RU',
    attributes: {
      betaTester: true,
      accountAge: 365,
    },
  },
  {
    id: 'user-002',
    displayName: 'Боб (Developer)',
    role: 'developer',
    country: 'US',
    attributes: {
      betaTester: true,
      accountAge: 180,
    },
  },
  {
    id: 'user-003',
    displayName: 'Кэрол (Regular User)',
    role: 'user',
    country: 'RU',
    attributes: {
      betaTester: false,
      accountAge: 30,
    },
  },
  {
    id: 'user-004',
    displayName: 'Дэн (New User)',
    role: 'user',
    country: 'GB',
    attributes: {
      betaTester: false,
      accountAge: 1,
    },
  },
  {
    id: 'user-005',
    displayName: 'Ева (Premium)',
    role: 'premium',
    country: 'DE',
    attributes: {
      betaTester: true,
      accountAge: 730,
      premiumTier: 'gold',
    },
  },
]
