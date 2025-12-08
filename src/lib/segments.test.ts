import { describe, expect, it } from "vitest";

import { derivePhoneSegments } from "./segments";

describe("derivePhoneSegments", () => {
	it("returns empty array for no digits", () => {
		expect(derivePhoneSegments("abc")).toEqual([]);
		expect(derivePhoneSegments("")).toEqual([]);
	});

	it("derives last digits and prefix segments", () => {
		expect(derivePhoneSegments("+7 (999) 123-4567")).toEqual([
			"phone:79991234567",
			"phone-last2:67",
			"phone-prefix3:999",
			"phone-last4:4567",
		]);
	});

	it("handles short numbers", () => {
		expect(derivePhoneSegments("12")).toEqual(["phone:12", "phone-last2:12"]);
		expect(derivePhoneSegments("123")).toEqual([
			"phone:123",
			"phone-last2:23",
			"phone-prefix3:123",
		]);
	});
});
