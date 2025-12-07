import type { UserContext } from "@/lib/featureFlags";

export type DemoUser = UserContext & {
	displayName: string;
};

export const demoUsers: DemoUser[] = [
	{
		id: "user-001",
		displayName: "Vika (Admin)",
		role: "admin",
		country: "RU",
		segments: ["employee", "old_customer"],
		isEmployee: true,
		isNewCustomer: false,
		phoneNumber: "+7 (999) 111-2233",
		birthDate: "1990-01-01",
		attributes: {
			betaTester: true,
			accountAge: 365,
		},
	},
	{
		id: "user-002",
		displayName: "Leo (Developer)",
		role: "developer",
		country: "US",
		segments: ["employee", "new_customer"],
		isEmployee: true,
		isNewCustomer: true,
		phoneNumber: "+1 415 555 1200",
		birthDate: "1992-05-20",
		attributes: {
			betaTester: true,
			accountAge: 180,
		},
	},
	{
		id: "user-003",
		displayName: "Irina (Regular)",
		role: "user",
		country: "RU",
		segments: ["non_employee", "old_customer"],
		isEmployee: false,
		isNewCustomer: false,
		phoneNumber: "+7 900 123 4500",
		birthDate: "1985-12-15",
		attributes: {
			betaTester: false,
			accountAge: 30,
		},
	},
	{
		id: "user-004",
		displayName: "Dina (New User)",
		role: "user",
		country: "GB",
		segments: ["non_employee", "new_customer"],
		isEmployee: false,
		isNewCustomer: true,
		phoneNumber: "+44 7700 900123",
		birthDate: "1998-03-09",
		attributes: {
			betaTester: false,
			accountAge: 1,
		},
	},
	{
		id: "user-005",
		displayName: "Mira (Premium)",
		role: "premium",
		country: "DE",
		segments: ["employee", "old_customer"],
		isEmployee: true,
		isNewCustomer: false,
		phoneNumber: "+49 151 200 45000",
		birthDate: "1988-07-14",
		attributes: {
			betaTester: true,
			accountAge: 730,
			premiumTier: "gold",
		},
	},
];
