// See https://svelte.dev/docs/kit/types#app.d.ts
import type { Person } from '#lib/server/types';

declare global {
	namespace App {
		interface Locals {
			db: D1Database;
			email: string;
			person: Person | null;
			people: Person[];
		}
	}
}

export {};
