import { createFileRoute } from "@tanstack/react-router";
import {
	AlertTriangle,
	Check,
	CheckCircle2,
	FlaskConical,
	Loader2,
	RefreshCw,
	User,
	X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { type DemoUser, demoUsers } from "@/data/demo-users";
import {
	evaluateFlags,
	type FeatureEnvironment,
	type FeatureFlag,
	fetchFlags,
} from "@/lib/featureFlags";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
	component: () => <FeatureFlagsTester />,
});

function FeatureFlagsTester() {
	const [flags, setFlags] = useState<FeatureFlag[]>([]);
	const [selectedUser, setSelectedUser] = useState<DemoUser>(demoUsers[0]);
	const [customUserId, setCustomUserId] = useState("");
	const [environment, setEnvironment] =
		useState<FeatureEnvironment>("development");
	const [evaluationResults, setEvaluationResults] = useState<
		Record<string, boolean>
	>({});
	const [segmentsInput, setSegmentsInput] = useState("");
	const [isEmployee, setIsEmployee] = useState<boolean | null>(null);
	const [isNewCustomer, setIsNewCustomer] = useState<boolean | null>(null);
	const [phoneNumber, setPhoneNumber] = useState("");
	const [birthDate, setBirthDate] = useState("");
	const [loading, setLoading] = useState(true);
	const [evaluating, setEvaluating] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [info, setInfo] = useState<string | null>(null);

	const loadFlags = useCallback(async () => {
		setLoading(true);
		setError(null);
		try {
			const data = await fetchFlags();
			setFlags(data);
		} catch (err) {
			setError(
				err instanceof Error
					? err.message
					: "Не удалось загрузить флаги из сервиса",
			);
		} finally {
			setLoading(false);
		}
	}, []);

	const evaluateAllFlags = useCallback(async () => {
		if (flags.length === 0) {
			setInfo("Нет флагов для оценки");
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
				.split(/[,\\n]/)
				.map((segment) => segment.trim())
				.filter(Boolean);

			const user = {
				...userBase,
				segments: parsedSegments,
				isEmployee: isEmployee ?? undefined,
				isNewCustomer: isNewCustomer ?? undefined,
				phoneNumber: phoneNumber.trim() || undefined,
				birthDate: birthDate.trim() || undefined,
			};
			const flagKeys = flags.map((f) => f.key);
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
		birthDate,
		customUserId,
		environment,
		flags,
		isEmployee,
		isNewCustomer,
		phoneNumber,
		segmentsInput,
		selectedUser,
	]);

	useEffect(() => {
		void loadFlags();
	}, [loadFlags]);

	useEffect(() => {
		setSegmentsInput((selectedUser.segments ?? []).join(", "));
		setIsEmployee(
			selectedUser.isEmployee === undefined ? null : !!selectedUser.isEmployee,
		);
		setIsNewCustomer(
			selectedUser.isNewCustomer === undefined
				? null
				: !!selectedUser.isNewCustomer,
		);
		setPhoneNumber(selectedUser.phoneNumber ?? "");
		setBirthDate(selectedUser.birthDate ?? "");
	}, [selectedUser]);

	useEffect(() => {
		if (flags.length > 0) {
			void evaluateAllFlags();
		}
	}, [flags, evaluateAllFlags]);

	const activeUserId = customUserId || selectedUser.id;
	const enabledCount = Object.values(evaluationResults).filter(Boolean).length;
	const totalCount = Object.keys(evaluationResults).length;
	const employeeSelection =
		isEmployee === null ? "unset" : isEmployee ? "yes" : "no";
	const newCustomerSelection =
		isNewCustomer === null ? "unset" : isNewCustomer ? "yes" : "no";

	const segmentHelperText =
		"Comma-separated keys, for example: employee, phone-last4:1234";

	const selectedUserChips = useMemo(() => {
		const chips: string[] = [];
		if (selectedUser.role) chips.push(selectedUser.role);
		if (selectedUser.country) chips.push(selectedUser.country);
		if (selectedUser.segments?.length) chips.push(...selectedUser.segments);
		return chips;
	}, [selectedUser.country, selectedUser.role, selectedUser.segments]);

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
						<h1 className="text-3xl font-semibold">
							Тестирование выдачи фич по пользователю
						</h1>
						<p className="text-muted-foreground">
							Проверьте поведение фич в разных окружениях и для разных профилей
							клиентов.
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
								<h2 className="text-xl font-semibold">Данные пользователя</h2>
							</div>
							<p className="mt-1 text-sm text-muted-foreground">
								Выберите готовый пресет или задайте произвольные данные, включая
								сегменты.
							</p>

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
									<Label>Профили для теста</Label>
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
									<Label>Custom User ID</Label>
									<Input
										placeholder="custom-user-123"
										value={customUserId}
										onChange={(e) => setCustomUserId(e.target.value)}
									/>
									<p className="text-xs text-muted-foreground">
										Leave empty to keep the selected preset user.
									</p>
								</div>

								<div className="space-y-2">
									<Label>Segments</Label>
									<Input
										placeholder="employee, phone-last4:1234"
										value={segmentsInput}
										onChange={(e) => setSegmentsInput(e.target.value)}
									/>
									<p className="text-xs text-muted-foreground">
										{segmentHelperText}
									</p>
								</div>

								<div className="grid grid-cols-2 gap-3">
									<div className="space-y-2">
										<Label>Employee status</Label>
										<select
											className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
											value={employeeSelection}
											onChange={(e) =>
												setIsEmployee(
													e.target.value === "unset"
														? null
														: e.target.value === "yes",
												)
											}
										>
											<option value="unset">Not set</option>
											<option value="yes">Employee</option>
											<option value="no">Not employee</option>
										</select>
									</div>
									<div className="space-y-2">
										<Label>Customer status</Label>
										<select
											className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
											value={newCustomerSelection}
											onChange={(e) =>
												setIsNewCustomer(
													e.target.value === "unset"
														? null
														: e.target.value === "yes",
												)
											}
										>
											<option value="unset">Not set</option>
											<option value="yes">New customer</option>
											<option value="no">Existing customer</option>
										</select>
									</div>
								</div>

								<div className="grid gap-3 md:grid-cols-2">
									<div className="space-y-2">
										<Label>Phone number</Label>
										<Input
											type="tel"
											placeholder="+7 999 111 2233"
											value={phoneNumber}
											onChange={(e) => setPhoneNumber(e.target.value)}
										/>
									</div>
									<div className="space-y-2">
										<Label>Birth date</Label>
										<Input
											type="date"
											value={birthDate}
											onChange={(e) => setBirthDate(e.target.value)}
										/>
									</div>
								</div>

								<div className="rounded-lg border bg-muted/30 p-3">
									<p className="text-xs font-medium text-muted-foreground">
										Текущий User ID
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
								<h2 className="text-xl font-semibold">Результаты по флагам</h2>
								<p className="text-sm text-muted-foreground">
									Запросите актуальные значения для выбранного пользователя.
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
									<span>Загружаем флаги...</span>
								</div>
							) : flags.length === 0 ? (
								<div className="rounded-lg border border-dashed border-border bg-muted/30 p-8 text-center text-muted-foreground">
									Нет флагов. Создайте их в админке.
								</div>
							) : (
								flags.map((flag) => {
									const isEnabled = evaluationResults[flag.key] ?? false;
									return (
										<div
											key={flag.key}
											className={cn(
												"rounded-lg border p-4 transition",
												isEnabled
													? "border-emerald-500/50 bg-emerald-500/5"
													: "border-border bg-muted/30",
											)}
										>
											<div className="flex items-start justify-between gap-3">
												<div className="min-w-0 flex-1">
													<div className="flex items-center gap-2">
														<p className="font-mono text-sm font-semibold">
															{flag.key}
														</p>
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
													</div>
													<p className="mt-1 text-sm text-muted-foreground">
														{flag.name}
													</p>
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
