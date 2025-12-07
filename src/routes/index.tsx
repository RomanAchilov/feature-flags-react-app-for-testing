import { createFileRoute } from '@tanstack/react-router'
import { useCallback, useEffect, useState } from 'react'
import {
  Check,
  FlaskConical,
  Loader2,
  RefreshCw,
  User,
  X,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { demoUsers, type DemoUser } from '@/data/demo-users'
import {
  evaluateFlags,
  fetchFlags,
  type FeatureEnvironment,
  type FeatureFlag,
} from '@/lib/featureFlags'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/')({
  component: () => <FeatureFlagsTester />,
})

function FeatureFlagsTester() {
  const [flags, setFlags] = useState<FeatureFlag[]>([])
  const [selectedUser, setSelectedUser] = useState<DemoUser>(demoUsers[0])
  const [customUserId, setCustomUserId] = useState('')
  const [environment, setEnvironment] = useState<FeatureEnvironment>('development')
  const [evaluationResults, setEvaluationResults] = useState<Record<string, boolean>>({})
  const [loading, setLoading] = useState(true)
  const [evaluating, setEvaluating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  const loadFlags = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchFlags()
      setFlags(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить флаги')
    } finally {
      setLoading(false)
    }
  }, [])

  const evaluateAllFlags = useCallback(async () => {
    if (flags.length === 0) {
      setInfo('Нет флагов для оценки')
      return
    }

    setEvaluating(true)
    setError(null)
    setInfo(null)
    try {
      const user = customUserId
        ? { ...selectedUser, id: customUserId, displayName: undefined }
        : selectedUser
      const flagKeys = flags.map((f) => f.key)
      const results = await evaluateFlags(environment, user, flagKeys)
      setEvaluationResults(results)
      setInfo('Флаги успешно оценены')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось оценить флаги')
    } finally {
      setEvaluating(false)
    }
  }, [flags, selectedUser, customUserId, environment])

  useEffect(() => {
    void loadFlags()
  }, [loadFlags])

  useEffect(() => {
    if (flags.length > 0) {
      void evaluateAllFlags()
    }
  }, [flags, evaluateAllFlags])

  const activeUserId = customUserId || selectedUser.id
  const enabledCount = Object.values(evaluationResults).filter(Boolean).length
  const totalCount = Object.keys(evaluationResults).length

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-6 pb-12 pt-8 space-y-6">
        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl border p-3">
            <FlaskConical className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm uppercase tracking-wide text-muted-foreground">
              Feature Flags Test App
            </p>
            <h1 className="text-3xl font-semibold">Тестирование фича флагов</h1>
            <p className="text-muted-foreground">
              Проверяйте работу фича флагов для разных пользователей и окружений
            </p>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadFlags()}
              disabled={loading}
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Обновить
            </Button>
          </div>
        </div>

        {error ? (
          <div className="mt-6 flex items-center gap-3 rounded-lg border border-red-500/50 bg-red-500/10 px-4 py-3 text-red-100">
            <AlertTriangle className="h-5 w-5" />
            <span>{error}</span>
          </div>
        ) : null}
        {info ? (
          <div className="mt-6 flex items-center gap-3 rounded-lg border border-emerald-500/50 bg-emerald-500/10 px-4 py-3 text-emerald-100">
            <CheckCircle2 className="h-5 w-5" />
            <span>{info}</span>
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-[1fr_1.5fr]">
          <section className="space-y-6">
            <div className="rounded-2xl border bg-card p-6 shadow-sm">
              <div className="flex items-center gap-2">
                <User className="h-5 w-5" />
                <h2 className="text-xl font-semibold">Настройки теста</h2>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Выберите пользователя и окружение для тестирования
              </p>

              <div className="mt-4 space-y-4">
                <div className="space-y-2">
                  <Label>Окружение</Label>
                  <select
                    className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                    value={environment}
                    onChange={(e) => setEnvironment(e.target.value as FeatureEnvironment)}
                  >
                    <option value="development">Development</option>
                    <option value="staging">Staging</option>
                    <option value="production">Production</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label>Тестовый пользователь</Label>
                  <div className="space-y-2">
                    {demoUsers.map((user) => (
                      <button
                        key={user.id}
                        type="button"
                        onClick={() => {
                          setSelectedUser(user)
                          setCustomUserId('')
                        }}
                        className={cn(
                          'w-full rounded-lg border p-3 text-left transition hover:border-primary/50',
                          selectedUser.id === user.id && !customUserId
                            ? 'border-primary bg-primary/5'
                            : 'bg-card',
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium">{user.displayName}</p>
                            <p className="text-xs text-muted-foreground">ID: {user.id}</p>
                          </div>
                          {selectedUser.id === user.id && !customUserId ? (
                            <Check className="h-5 w-5 text-primary" />
                          ) : null}
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1">
                          {user.role ? (
                            <span className="rounded-full border px-2 py-0.5 text-[10px]">
                              {user.role}
                            </span>
                          ) : null}
                          {user.country ? (
                            <span className="rounded-full border px-2 py-0.5 text-[10px]">
                              {user.country}
                            </span>
                          ) : null}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Или введите свой User ID</Label>
                  <Input
                    placeholder="custom-user-123"
                    value={customUserId}
                    onChange={(e) => setCustomUserId(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Оставьте пустым, чтобы использовать выбранного пользователя
                  </p>
                </div>

                <div className="rounded-lg border bg-muted/30 p-3">
                  <p className="text-xs font-medium text-muted-foreground">Активный User ID</p>
                  <p className="mt-1 text-sm font-mono">{activeUserId}</p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border bg-card p-6 shadow-sm">
              <h3 className="text-lg font-semibold">Статистика</h3>
              <div className="mt-4 grid grid-cols-2 gap-4">
                <div className="rounded-lg border bg-muted/30 p-4">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Всего флагов</p>
                  <p className="mt-1 text-2xl font-bold">{totalCount}</p>
                </div>
                <div className="rounded-lg border bg-emerald-500/10 p-4">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Включено</p>
                  <p className="mt-1 text-2xl font-bold text-emerald-400">{enabledCount}</p>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold">Результаты оценки флагов</h2>
                <p className="text-sm text-muted-foreground">
                  Текущее состояние флагов для выбранного пользователя
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => void evaluateAllFlags()}
                disabled={evaluating || flags.length === 0}
              >
                {evaluating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                Оценить
              </Button>
            </div>

            <div className="mt-6 space-y-3">
              {loading ? (
                <div className="flex items-center justify-center gap-2 rounded-lg border bg-muted/30 p-8">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Загрузка флагов...</span>
                </div>
              ) : flags.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border bg-muted/30 p-8 text-center text-muted-foreground">
                  Нет флагов. Создайте их в админ-панели!
                </div>
              ) : (
                flags.map((flag) => {
                  const isEnabled = evaluationResults[flag.key] ?? false
                  return (
                    <div
                      key={flag.key}
                      className={cn(
                        'rounded-lg border p-4 transition',
                        isEnabled
                          ? 'border-emerald-500/50 bg-emerald-500/5'
                          : 'border-border bg-muted/30',
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-mono text-sm font-semibold">{flag.key}</p>
                            <div
                              className={cn(
                                'flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
                                isEnabled
                                  ? 'bg-emerald-500/20 text-emerald-400'
                                  : 'bg-red-500/20 text-red-400',
                              )}
                            >
                              {isEnabled ? (
                                <>
                                  <Check className="h-3 w-3" />
                                  Включен
                                </>
                              ) : (
                                <>
                                  <X className="h-3 w-3" />
                                  Выключен
                                </>
                              )}
                            </div>
                          </div>
                          <p className="mt-1 text-sm text-muted-foreground">{flag.name}</p>
                          {flag.description ? (
                            <p className="mt-1 text-xs text-muted-foreground">
                              {flag.description}
                            </p>
                          ) : null}
                          {flag.tags.length > 0 ? (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {flag.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded-full border px-2 py-0.5 text-[10px] text-muted-foreground"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
