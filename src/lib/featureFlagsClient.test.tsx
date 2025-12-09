/* @vitest-environment jsdom */

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
	FeatureFlagsProvider,
	FF,
	loadFeatureFlag,
	resetFeatureFlagCache,
	resolveFeatureFlag,
} from "./featureFlagsClient";

type FlagRequestInput = Parameters<typeof resolveFeatureFlag>[0];
type LoaderRequestInput = Parameters<typeof loadFeatureFlag>[0];

const jsonResponse = (body: unknown, status = 200) =>
	({
		ok: status >= 200 && status < 300,
		status,
		statusText: status >= 200 && status < 300 ? "OK" : "Error",
		json: () => Promise.resolve(body),
	}) as Response;

const mockFetch = (response: Response | Promise<Response>) => {
	vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
};

describe("feature flags client helpers", () => {
	afterEach(() => {
		resetFeatureFlagCache();
		cleanup();
		vi.restoreAllMocks();
		vi.unstubAllGlobals();
	});

	it("возвращает значение флага и кеширует запрос", async () => {
		const fetchResponse = jsonResponse({ flags: { "new-ui": true } });
		mockFetch(fetchResponse);

		const request: FlagRequestInput = {
			name: "new-ui",
			type: "boolean" as const,
			environment: "development",
			context: { id: "u-1" },
			fallback: false,
		};

		const first = await resolveFeatureFlag(request);
		const second = await resolveFeatureFlag(request);

		expect(first.value).toBe(true);
		expect(second.value).toBe(true);
		expect(vi.mocked(fetch)).toHaveBeenCalledTimes(1);
	});

	it("отдает fallback при ошибке evaluate", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn().mockRejectedValue(new Error("network down")),
		);

		const result = await resolveFeatureFlag({
			name: "broken-flag",
			type: "boolean",
			environment: "staging",
			context: { id: "u-2" },
			fallback: true,
		});

		expect(result.value).toBe(true);
		expect(result.source).toBe("fallback");
		expect(result.error?.message).toContain("network down");
	});

	it("можно использовать в loader через loadFeatureFlag", async () => {
		mockFetch(jsonResponse({ flags: { loaderFlag: false } }));

		const request: LoaderRequestInput = {
			name: "loaderFlag",
			type: "boolean",
			environment: "production",
			context: { id: "loader" },
			fallback: true,
		};

		const value = await loadFeatureFlag(request);

		expect(value).toBe(false);
	});
});

describe("FF компонент", () => {
	afterEach(() => {
		resetFeatureFlagCache();
		cleanup();
		vi.restoreAllMocks();
		vi.unstubAllGlobals();
	});

	it("показывает дочерний контент при включенном флаге", async () => {
		mockFetch(jsonResponse({ flags: { "flag-a": true } }));

		render(
			<FeatureFlagsProvider
				environment="development"
				context={{ id: "ui-user" }}
			>
				<FF name="flag-a" fallback={false}>
					Видимый контент
				</FF>
			</FeatureFlagsProvider>,
		);

		await waitFor(() =>
			expect(screen.getByText("Видимый контент")).toBeTruthy(),
		);
	});

	it("скрывает дочерний контент при fallback=false", async () => {
		vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));

		render(
			<FeatureFlagsProvider
				environment="development"
				context={{ id: "ui-user" }}
			>
				<FF name="flag-b" fallback={false}>
					Скрытый контент
				</FF>
			</FeatureFlagsProvider>,
		);

		await waitFor(() =>
			expect(screen.queryByText("Скрытый контент")).toBeNull(),
		);
	});
});
