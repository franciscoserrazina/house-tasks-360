import { dev } from '$app/env';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const COLORS = ['#2563EB', '#E07A2E', '#2E7D5B', '#9333EA'];

export const load: PageServerLoad = ({ locals }) => {
	const taken = new Set(locals.people.map((p) => p.color));
	return {
		email: locals.email,
		person: locals.person,
		colors: COLORS.map((c) => ({ c, taken: taken.has(c) && locals.person?.color !== c })),
		dev
	};
};

export const actions: Actions = {
	save: async ({ request, locals }) => {
		const f = await request.formData();
		const name = String(f.get('name') ?? '').trim().slice(0, 30);
		const color = String(f.get('color') ?? '');
		if (!name) return fail(400, { error: 'Name?' });
		if (!COLORS.includes(color)) return fail(400, { error: 'Pick a colour' });
		await locals.db
			.prepare(
				'INSERT INTO people (email, name, color) VALUES (?, ?, ?) ON CONFLICT(email) DO UPDATE SET name = excluded.name, color = excluded.color'
			)
			.bind(locals.email, name, color)
			.run();
		redirect(303, '/');
	},
	switch: async ({ cookies }) => {
		// local development only: act as the other person
		if (!dev) return fail(404);
		const now = cookies.get('dev_as') ?? 'you@dev.local';
		cookies.set('dev_as', now === 'you@dev.local' ? 'her@dev.local' : 'you@dev.local', { path: '/' });
		redirect(303, '/');
	}
};
