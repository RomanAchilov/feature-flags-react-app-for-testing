import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { AlertCircle, Check, Sparkles, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { evaluateFlags, type FeatureEnvironment } from '@/lib/featureFlags'

export const Route = createFileRoute('/demo/feature-example')({
  component: () => <FeatureFlagExample />,
})

/**
 * Пример компонента, который использует фича флаги
 * для включения/выключения функциональности
 */
function FeatureFlagExample() {
  const [flags, setFlags] = useState({
    newCheckoutFlow: false,
    darkMode: false,
    premiumFeatures: false,
  })

  useEffect(() => {
    // В реальном приложении пользователь и окружение
    // берутся из контекста/стейта приложения
    const loadFlags = async () => {
      try {
        const result = await evaluateFlags(
          'development' as FeatureEnvironment,
          {
            id: 'user-001',
            role: 'admin',
            country: 'RU',
          },
          ['new-checkout-flow', 'dark-mode', 'premium-features'],
        )

        setFlags({
          newCheckoutFlow: result['new-checkout-flow'] ?? false,
          darkMode: result['dark-mode'] ?? false,
          premiumFeatures: result['premium-features'] ?? false,
        })
      } catch (error) {
        console.error('Failed to load feature flags:', error)
      }
    }

    void loadFlags()
  }, [])

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="rounded-2xl border bg-card p-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-6 w-6" />
            <h1 className="text-2xl font-bold">Пример использования фича флагов</h1>
          </div>
          <p className="mt-2 text-muted-foreground">
            Этот компонент демонстрирует, как условно рендерить функциональность на основе фича
            флагов
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Пример 1: Новый флоу оплаты */}
          <div className="rounded-2xl border bg-card p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Оплата</h2>
              <FlagBadge enabled={flags.newCheckoutFlow} label="new-checkout-flow" />
            </div>
            {flags.newCheckoutFlow ? (
              <div className="mt-4 space-y-3">
                <div className="rounded-lg border border-emerald-500/50 bg-emerald-500/10 p-4">
                  <p className="text-sm font-medium text-emerald-400">✨ Новый процесс оплаты</p>
                  <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                    <li>• Экспресс-оформление в один клик</li>
                    <li>• Сохраненные платежные методы</li>
                    <li>• Улучшенная безопасность</li>
                  </ul>
                </div>
                <Button className="w-full">Оплатить (Новый флоу)</Button>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                <div className="rounded-lg border bg-muted/30 p-4">
                  <p className="text-sm font-medium">Стандартный процесс оплаты</p>
                  <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                    <li>• Классическая форма</li>
                    <li>• Пошаговое заполнение</li>
                  </ul>
                </div>
                <Button variant="outline" className="w-full">
                  Перейти к оплате
                </Button>
              </div>
            )}
          </div>

          {/* Пример 2: Темная тема */}
          <div className="rounded-2xl border bg-card p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Настройки темы</h2>
              <FlagBadge enabled={flags.darkMode} label="dark-mode" />
            </div>
            <div className="mt-4 space-y-3">
              {flags.darkMode ? (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">
                    Темная тема доступна! Выберите предпочитаемый режим:
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      className="rounded-lg border p-3 text-xs hover:border-primary"
                    >
                      🌞 Светлая
                    </button>
                    <button
                      type="button"
                      className="rounded-lg border p-3 text-xs hover:border-primary"
                    >
                      🌙 Темная
                    </button>
                    <button
                      type="button"
                      className="rounded-lg border p-3 text-xs hover:border-primary"
                    >
                      🔄 Авто
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-dashed bg-muted/30 p-4 text-center">
                  <AlertCircle className="mx-auto h-8 w-8 text-muted-foreground" />
                  <p className="mt-2 text-sm text-muted-foreground">
                    Темная тема пока не доступна
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Пример 3: Premium функции */}
          <div className="rounded-2xl border bg-card p-6 md:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Премиум функции</h2>
              <FlagBadge enabled={flags.premiumFeatures} label="premium-features" />
            </div>
            <div className="mt-4">
              {flags.premiumFeatures ? (
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-4">
                    <p className="font-medium text-amber-400">📊 Аналитика</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Детальная статистика использования
                    </p>
                  </div>
                  <div className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-4">
                    <p className="font-medium text-amber-400">🎨 Кастомизация</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Полная персонализация интерфейса
                    </p>
                  </div>
                  <div className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-4">
                    <p className="font-medium text-amber-400">🚀 Приоритет</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Приоритетная поддержка 24/7
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border bg-muted/30 p-6 text-center">
                  <p className="text-sm text-muted-foreground">
                    Премиум функции доступны только для подписчиков
                  </p>
                  <Button className="mt-4" size="sm">
                    Перейти на Premium
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border bg-card p-6">
          <h3 className="text-lg font-semibold">Как это работает?</h3>
          <div className="mt-4 space-y-3 text-sm text-muted-foreground">
            <p>
              1. При загрузке компонента вызывается <code>evaluateFlags()</code> для получения
              состояния флагов
            </p>
            <p>
              2. API возвращает объект с булевыми значениями для каждого запрошенного флага
            </p>
            <p>
              3. Компонент использует эти значения для условного рендеринга функциональности
            </p>
            <p>
              4. Вы можете управлять флагами через админ панель без изменения кода приложения
            </p>
          </div>
          <div className="mt-4 rounded-lg bg-muted/30 p-4 font-mono text-xs">
            <pre>
              {`const result = await evaluateFlags(
  environment,
  user,
  ['new-checkout-flow', 'dark-mode']
)

if (result['new-checkout-flow']) {
  // Показываем новый флоу оплаты
} else {
  // Показываем старый флоу
}`}
            </pre>
          </div>
        </div>
      </div>
    </div>
  )
}

function FlagBadge({ enabled, label }: { enabled: boolean; label: string }) {
  return (
    <div
      className={`flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium ${
        enabled
          ? 'bg-emerald-500/20 text-emerald-400'
          : 'bg-red-500/20 text-red-400'
      }`}
    >
      {enabled ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
      {label}
    </div>
  )
}
