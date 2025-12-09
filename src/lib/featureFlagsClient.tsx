import {
	createContext,
	type ReactElement,
	type ReactNode,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";
import { z } from "zod";

import {
	evaluateFlags,
	type FeatureEnvironment,
	FeatureEnvironmentSchema,
	type UserContext,
	UserContextSchema,
} from "./featureFlags";

const FlagTypeSchema = z.literal("boolean");

const FlagRequestSchema = z.object({
	name: z.string().min(1),
	type: FlagTypeSchema.default("boolean"),
	environment: FeatureEnvironmentSchema,
	context: UserContextSchema,
	fallback: z.boolean().default(false),
});

type FlagRequest = z.infer<typeof FlagRequestSchema>;

type FlagResolution = {
	value: boolean;
	source: "remote" | "fallback";
	error: Error | null;
};

type CacheValue = Promise<FlagResolution> | FlagResolution;

const flagCache = new Map<string, CacheValue>();

function stableSerialize(value: unknown): string {
	if (value === null) {
		return "null";
	}

	if (Array.isArray(value)) {
		return `[${value.map(stableSerialize).join(",")}]`;
	}

	if (typeof value === "object") {
		const entries = Object.entries(value as Record<string, unknown>).sort(
			([left], [right]) => left.localeCompare(right),
		);

		const serialized = entries
			.map(
				([key, entryValue]) =>
					`${JSON.stringify(key)}:${stableSerialize(entryValue)}`,
			)
			.join(",");

		return `{${serialized}}`;
	}

	return JSON.stringify(value) ?? "undefined";
}

const buildCacheKey = (request: FlagRequest) =>
	`${request.environment}:${request.name}:${stableSerialize(request.context)}:fallback:${String(request.fallback)}`;

async function evaluateSingleFlag(
	request: FlagRequest,
): Promise<FlagResolution> {
	try {
		const flags = await evaluateFlags(request.environment, request.context, [
			request.name,
		]);
		const remoteValue = flags[request.name];

		if (typeof remoteValue === "boolean") {
			return { value: remoteValue, source: "remote", error: null };
		}

		return {
			value: request.fallback,
			source: "fallback",
			error: new Error(`Флаг ${request.name} не вернул корректное значение`),
		};
	} catch (error) {
		const normalizedError =
			error instanceof Error
				? error
				: new Error("Не удалось получить значение фича-флага");

		return {
			value: request.fallback,
			source: "fallback",
			error: normalizedError,
		};
	}
}

export async function resolveFeatureFlag(
	request: FlagRequest,
): Promise<FlagResolution> {
	const parsedRequest = FlagRequestSchema.parse(request);
	const cacheKey = buildCacheKey(parsedRequest);
	const cached = flagCache.get(cacheKey);

	if (cached) {
		return await Promise.resolve(cached);
	}

	const pending = evaluateSingleFlag(parsedRequest);
	flagCache.set(cacheKey, pending);

	const resolved = await pending;
	flagCache.set(cacheKey, resolved);
	return resolved;
}

export function resetFeatureFlagCache() {
	flagCache.clear();
}

type FeatureFlagsContextValue = {
	environment: FeatureEnvironment;
	context: UserContext;
};

const FeatureFlagsContext = createContext<FeatureFlagsContextValue | null>(
	null,
);

type FeatureFlagsProviderProps = FeatureFlagsContextValue & {
	children: ReactNode;
};

export function FeatureFlagsProvider({
	environment,
	context,
	children,
}: FeatureFlagsProviderProps) {
	const value = useMemo(
		() => ({ environment, context }),
		[environment, context],
	);

	return (
		<FeatureFlagsContext.Provider value={value}>
			{children}
		</FeatureFlagsContext.Provider>
	);
}

const ensureContext = (
	overrideEnvironment: FeatureEnvironment | undefined,
	overrideContext: UserContext | undefined,
	provider: FeatureFlagsContextValue | null,
): FeatureFlagsContextValue => {
	const environment = overrideEnvironment ?? provider?.environment;
	const context = overrideContext ?? provider?.context;

	if (!environment || !context) {
		throw new Error(
			"Для проверки фича-флага нужно передать environment и context либо через FF/хук, либо через FeatureFlagsProvider.",
		);
	}

	return { environment, context };
};

type UseFeatureFlagOptions = {
	name: string;
	type?: "boolean";
	environment?: FeatureEnvironment;
	context?: UserContext;
	fallback?: boolean;
};

type UseFeatureFlagState = FlagResolution & { loading: boolean };

export function useFeatureFlag(
	options: UseFeatureFlagOptions,
): UseFeatureFlagState {
	const provider = useContext(FeatureFlagsContext);
	const { environment, context } = ensureContext(
		options.environment,
		options.context,
		provider,
	);

	const fallback = options.fallback ?? false;
	const name = options.name;

	const request = useMemo(
		() =>
			FlagRequestSchema.parse({
				name,
				fallback,
				type: "boolean",
				environment,
				context,
			}),
		[context, environment, fallback, name],
	);

	const [state, setState] = useState<UseFeatureFlagState>({
		value: request.fallback,
		source: "fallback",
		error: null,
		loading: true,
	});

	useEffect(() => {
		let isActive = true;
		setState((prev) => ({ ...prev, loading: true, error: null }));

		void resolveFeatureFlag(request).then((result) => {
			if (!isActive) return;
			setState({ ...result, loading: false });
		});

		return () => {
			isActive = false;
		};
	}, [request]);

	return state;
}

type FFProps = UseFeatureFlagOptions & {
	children: ReactNode;
	loadingFallback?: ReactNode;
};

export function FF({
	children,
	loadingFallback = null,
	...options
}: FFProps): ReactElement | null {
	const { value, loading } = useFeatureFlag(options);

	if (loading) return <>{loadingFallback}</>;
	if (!value) return null;

	return <>{children}</>;
}

type LoaderFlagRequest = {
	name: string;
	type?: "boolean";
	environment: FeatureEnvironment;
	context: UserContext;
	fallback?: boolean;
};

export async function loadFeatureFlag(
	request: LoaderFlagRequest,
): Promise<boolean> {
	const normalized = FlagRequestSchema.parse({ ...request, type: "boolean" });
	const result = await resolveFeatureFlag(normalized);
	return result.value;
}
