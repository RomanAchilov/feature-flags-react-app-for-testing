import { createFileRoute } from "@tanstack/react-router";
import {
	AlertTriangle,
	Check,
	CheckCircle2,
	FlaskConical,
	Loader2,
	Plus,
	RefreshCw,
	Sparkles,
	Trash2,
	User,
	X,
} from "lucide-react";
import {
	useCallback,
	useEffect,
	useId,
	useMemo,
	useRef,
	useState,
} from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { type DemoUser, demoUsers } from "@/data/demo-users";
import { evaluateFlags, type FeatureEnvironment } from "@/lib/featureFlags";
import { derivePhoneSegments } from "@/lib/segments";
import { cn } from "@/lib/utils";

const LOCAL_STORAGE_FLAGS_KEY = "feature-flags-tester:flags";

export const Route = createFileRoute("/")({
	component: () => <FeatureFlagsTester />,
});

function loadFlagsFromStorage(): string[] {
	try {
		const stored = localStorage.getItem(LOCAL_STORAGE_FLAGS_KEY);
		if (stored) {
			const parsed = JSON.parse(stored);
			if (Array.isArray(parsed)) {
				return parsed.filter((f) => typeof f === "string" && f.trim());
			}
		}
	} catch {
		// Игнорируем ошибки парсинга
	}
	return [];
}

function saveFlagsToStorage(flags: string[]) {
	localStorage.setItem(LOCAL_STORAGE_FLAGS_KEY, JSON.stringify(flags));
}

function FeatureFlagsTester() {
	const [flagKeys, setFlagKeys] = useState<string[]>(() =>
		loadFlagsFromStorage(),
	);
	const flagInputRef = useRef<HTMLInputElement>(null);
	const [selectedUser, setSelectedUser] = useState<DemoUser>(demoUsers[0]);
	const [customUserId, setCustomUserId] = useState("");
	const [environment, setEnvironment] =
		useState<FeatureEnvironment>("development");
	const [evaluationResults, setEvaluationResults] = useState<
		Record<string, boolean>
	>({});
	const [segmentsInput, setSegmentsInput] = useState("");
	const [phoneNumber, setPhoneNumber] = useState("");
	const [birthDate, setBirthDate] = useState("");
	const [autoPhoneSegments, setAutoPhoneSegments] = useState(true);
	const [evaluating, setEvaluating] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [info, setInfo] = useState<string | null>(null);
	const autoSegmentsId = useId();

	const applyUserPreset = useCallback((user: DemoUser) => {
		setSegmentsInput((user.segments ?? []).join(", "));
		setPhoneNumber(user.phoneNumber ?? "");
		setBirthDate(user.birthDate ?? "");
	}, []);

	const addFlag = useCallback(
		(inputValue?: string) => {
			// Берём значение напрямую из DOM
			const value = inputValue ?? flagInputRef.current?.value ?? "";
			const trimmed = value.trim();
			if (!trimmed) return;

			if (flagKeys.includes(trimmed)) {
				setError(`Флаг "${trimmed}" уже добавлен`);
				return;
			}

			const updated = [...flagKeys, trimmed];
			setFlagKeys(updated);
			saveFlagsToStorage(updated);
			if (flagInputRef.current) {
				flagInputRef.current.value = "";
			}
			setError(null);
		},
		[flagKeys],
	);

	const removeFlag = useCallback(
		(key: string) => {
			const updated = flagKeys.filter((f) => f !== key);
			setFlagKeys(updated);
			saveFlagsToStorage(updated);
			setEvaluationResults((prev) => {
				const next = { ...prev };
				delete next[key];
				return next;
			});
		},
		[flagKeys],
	);

	const evaluateAllFlags = useCallback(async () => {
		if (flagKeys.length === 0) {
			setInfo("Добавьте хотя бы один флаг для оценки");
			return;
		}

		setEvaluating(true);
		setError(null);
		setInfo(null);
		try {
			const { displayName: _displayName, ...userBase } = customUserId
				? { ...selectedUser, id: customUserId }
				: selectedUser;
			const parsedSegments = segmentsInput
				.split(/[,\n]/)
				.map((segment) => segment.trim())
				.filter(Boolean);

			const derivedSegments = autoPhoneSegments
				? derivePhoneSegments(phoneNumber)
				: [];
			const mergedSegments = Array.from(
				new Set([...parsedSegments, ...derivedSegments]),
			);
			const user = {
				...userBase,
				segments: mergedSegments,
				phoneNumber: phoneNumber.trim() || undefined,
				birthDate: birthDate.trim() || undefined,
			};
			const results = await evaluateFlags(environment, user, flagKeys);
			setEvaluationResults(results);
			setInfo("Оценка флагов завершена");
		} catch (err) {
			setError(
				err instanceof Error
					? err.message
					: "Не удалось выполнить запрос к evaluate",
			);
		} finally {
			setEvaluating(false);
		}
	}, [
		autoPhoneSegments,
		birthDate,
		customUserId,
		environment,
		flagKeys,
		phoneNumber,
		segmentsInput,
		selectedUser,
	]);

	useEffect(() => {
		applyUserPreset(selectedUser);
	}, [applyUserPreset, selectedUser]);

	useEffect(() => {
		if (flagKeys.length > 0) {
			void evaluateAllFlags();
		}
	}, [flagKeys.length, evaluateAllFlags]);

	const derivedSegments = useMemo(
		() => derivePhoneSegments(phoneNumber),
		[phoneNumber],
	);
	const activeUserId = customUserId || selectedUser.id;
	const enabledCount = Object.values(evaluationResults).filter(Boolean).length;
	const totalCount = flagKeys.length;

	const segmentHelperText =
		"Сегменты через запятую, например: employee, phone-last4:1234. Номер телефона добавит сегменты автоматически.";

	const selectedUserChips = useMemo(() => {
		const chips: string[] = [];
		if (selectedUser.segments?.length) chips.push(...selectedUser.segments);
		return chips;
	}, [selectedUser.segments]);

	const handleFlagFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		const form = e.currentTarget;
		const formData = new FormData(form);
		const inputValue = formData.get("flagKey") as string;
		addFlag(inputValue);
	};

	return (
		<div className="min-h-screen bg-background text-foreground">
			<div className="mx-auto max-w-7xl px-6 pb-12 pt-8 space-y-6">
				<div className="flex flex-wrap items-center gap-3">
					<div className="rounded-xl border p-3">
						<FlaskConical className="h-6 w-6" />
					</div>
					<div>
						<p className="text-sm uppercase tracking-wide text-muted-foreground">
							Тестер фича-флагов
						</p>
						<h1 className="text-3xl font-semibold">
							Проверяйте поведение флагов как в проде
						</h1>
						<p className="text-muted-foreground">
							Введите ключи флагов, выберите пользователя и окружение — увидите
							реальные результаты оценки.
						</p>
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

				<div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
					<section className="space-y-6">
						<div className="rounded-2xl border bg-card p-6 shadow-sm">
							<div className="flex items-center gap-2">
								<User className="h-5 w-5" />
								<h2 className="text-xl font-semibold">Данные пользователя</h2>
							</div>
							<p className="mt-1 text-sm text-muted-foreground">
								Соберите контекст пользователя — сегменты и телефон. Остальное
								не учитывается.
							</p>

							<div className="mt-4 flex flex-wrap gap-2">
								<Button
									variant="outline"
									size="sm"
									type="button"
									onClick={() => applyUserPreset(selectedUser)}
									disabled={evaluating}
								>
									Сбросить поля к пресету
								</Button>
							</div>

							<div className="mt-4 space-y-4">
								<div className="space-y-2">
									<Label>Окружение</Label>
									<select
										className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
										value={environment}
										onChange={(e) =>
											setEnvironment(e.target.value as FeatureEnvironment)
										}
									>
										<option value="development">Development</option>
										<option value="staging">Staging</option>
										<option value="production">Production</option>
									</select>
								</div>

								<div className="space-y-2">
									<Label>Пресеты пользователей</Label>
									<div className="space-y-2">
										{demoUsers.map((user) => {
											const isSelected =
												selectedUser.id === user.id && !customUserId;
											return (
												<button
													key={user.id}
													type="button"
													onClick={() => {
														setSelectedUser(user);
														setCustomUserId("");
													}}
													className={cn(
														"w-full rounded-lg border p-3 text-left transition hover:border-primary/50",
														isSelected
															? "border-primary bg-primary/5"
															: "bg-card",
													)}
												>
													<div className="flex items-center justify-between">
														<div>
															<p className="text-sm font-medium">
																{user.displayName}
															</p>
															<p className="text-xs text-muted-foreground">
																ID: {user.id}
															</p>
														</div>
														{isSelected ? (
															<Check className="h-5 w-5 text-primary" />
														) : null}
													</div>
													{selectedUserChips.length > 0 ? (
														<div className="mt-2 flex flex-wrap gap-1">
															{selectedUserChips.map((chip) => (
																<span
																	key={`${user.id}-${chip}`}
																	className="rounded-full border px-2 py-0.5 text-[10px]"
																>
																	{chip}
																</span>
															))}
														</div>
													) : null}
												</button>
											);
										})}
									</div>
								</div>

								<div className="space-y-2">
									<Label>Свои ID (опционально)</Label>
									<Input
										placeholder="custom-user-123"
										value={customUserId}
										onChange={(e) => setCustomUserId(e.target.value)}
									/>
									<p className="text-xs text-muted-foreground">
										Оставьте пустым, чтобы использовать выбранный пресет.
									</p>
								</div>

								<div className="space-y-2">
									<div className="flex items-center justify-between gap-3">
										<div>
											<Label>Сегменты</Label>
											<p className="text-xs text-muted-foreground">
												{segmentHelperText}
											</p>
										</div>
										<div className="flex items-center gap-2 text-xs text-muted-foreground">
											<Sparkles className="h-4 w-4" />
											<Label
												htmlFor={autoSegmentsId}
												className="cursor-pointer text-xs text-muted-foreground"
											>
												Добавлять сегменты по номеру
											</Label>
											<Switch
												id={autoSegmentsId}
												checked={autoPhoneSegments}
												onCheckedChange={setAutoPhoneSegments}
												aria-label="Переключить автосегменты телефона"
											/>
										</div>
									</div>
									<Input
										placeholder="employee, phone-last4:1234"
										value={segmentsInput}
										onChange={(e) => setSegmentsInput(e.target.value)}
									/>
									{derivedSegments.length > 0 ? (
										<div className="flex flex-wrap gap-1">
											{derivedSegments.map((segment) => (
												<span
													key={segment}
													className={cn(
														"rounded-full border px-2 py-0.5 text-[10px]",
														autoPhoneSegments
															? "border-emerald-500/60 bg-emerald-500/10 text-emerald-300"
															: "text-muted-foreground",
													)}
												>
													{segment}
												</span>
											))}
										</div>
									) : null}
								</div>

								<div className="grid gap-3 md:grid-cols-2">
									<div className="space-y-2">
										<Label>Телефон</Label>
										<Input
											type="tel"
											placeholder="+7 999 111 2233"
											value={phoneNumber}
											onChange={(e) => setPhoneNumber(e.target.value)}
										/>
									</div>
									<div className="space-y-2">
										<Label>Дата рождения</Label>
										<Input
											type="date"
											value={birthDate}
											onChange={(e) => setBirthDate(e.target.value)}
										/>
									</div>
								</div>

								<div className="rounded-lg border bg-muted/30 p-3">
									<p className="text-xs font-medium text-muted-foreground">
										Итоговый User ID
									</p>
									<p className="mt-1 text-sm font-mono">{activeUserId}</p>
								</div>
							</div>
						</div>

						<div className="rounded-2xl border bg-card p-6 shadow-sm">
							<h3 className="text-lg font-semibold">Статистика</h3>
							<div className="mt-4 grid grid-cols-2 gap-4">
								<div className="rounded-lg border bg-muted/30 p-4">
									<p className="text-xs uppercase tracking-wide text-muted-foreground">
										Всего флагов
									</p>
									<p className="mt-1 text-2xl font-bold">{totalCount}</p>
								</div>
								<div className="rounded-lg border bg-emerald-500/10 p-4">
									<p className="text-xs uppercase tracking-wide text-muted-foreground">
										Включено
									</p>
									<p className="mt-1 text-2xl font-bold text-emerald-400">
										{enabledCount}
									</p>
								</div>
							</div>
						</div>
					</section>

					<section className="rounded-2xl border bg-card p-6 shadow-sm">
						<div className="flex items-center justify-between">
							<div>
								<h2 className="text-xl font-semibold">Флаги для проверки</h2>
								<p className="text-sm text-muted-foreground">
									Добавьте ключи флагов и проверьте их значения.
								</p>
							</div>
							<Button
								size="sm"
								onClick={() => void evaluateAllFlags()}
								disabled={evaluating || flagKeys.length === 0}
							>
								{evaluating ? (
									<Loader2 className="h-4 w-4 animate-spin" />
								) : (
									<RefreshCw className="h-4 w-4" />
								)}
								Оценить
							</Button>
						</div>

						<form onSubmit={handleFlagFormSubmit} className="mt-4 flex gap-2">
							<Input
								ref={flagInputRef}
								name="flagKey"
								placeholder="Введите ключ флага, например: new-checkout"
								defaultValue=""
								className="flex-1"
							/>
							<Button type="submit" variant="outline" size="icon">
								<Plus className="h-4 w-4" />
							</Button>
						</form>
						<p className="mt-1 text-xs text-muted-foreground">
							Введите ключ флага и нажмите Enter или кнопку «+». Список
							сохраняется в браузере.
						</p>

						<div className="mt-6 space-y-3">
							{flagKeys.length === 0 ? (
								<div className="rounded-lg border border-dashed border-border bg-muted/30 p-8 text-center text-muted-foreground">
									Нет добавленных флагов. Введите ключ флага выше, чтобы начать
									тестирование.
								</div>
							) : (
								flagKeys.map((key) => {
									const isEnabled = evaluationResults[key] ?? false;
									const hasResult = key in evaluationResults;
									return (
										<div
											key={key}
											className={cn(
												"rounded-lg border p-4 transition",
												hasResult
													? isEnabled
														? "border-emerald-500/50 bg-emerald-500/5"
														: "border-border bg-muted/30"
													: "border-dashed border-border bg-muted/10",
											)}
										>
											<div className="flex items-center justify-between gap-3">
												<div className="flex items-center gap-2">
													<p className="font-mono text-sm font-semibold">
														{key}
													</p>
													{hasResult ? (
														<div
															className={cn(
																"flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
																isEnabled
																	? "bg-emerald-500/20 text-emerald-400"
																	: "bg-red-500/20 text-red-400",
															)}
														>
															{isEnabled ? (
																<>
																	<Check className="h-3 w-3" />
																	On
																</>
															) : (
																<>
																	<X className="h-3 w-3" />
																	Off
																</>
															)}
														</div>
													) : (
														<span className="text-xs text-muted-foreground">
															(ожидает оценки)
														</span>
													)}
												</div>
												<Button
													variant="ghost"
													size="icon"
													onClick={() => removeFlag(key)}
													className="h-8 w-8 text-muted-foreground hover:text-destructive"
												>
													<Trash2 className="h-4 w-4" />
												</Button>
											</div>
										</div>
									);
								})
							)}
						</div>
					</section>
				</div>
			</div>
		</div>
	);
}
