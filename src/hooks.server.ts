import { env } from 'cloudflare:workers';
import { dev } from '$app/env';
import { error, redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { accessEmail } from '#lib/server/access';
import { migrate } from '#lib/server/migrate';
import type { Person } from '#lib/server/types';

export const handle: Handle = async ({ event, resolve }) => {
	if (!env.DB) error(500, 'No database binding');

	let email: string | null;
	if (dev) {
		// Locally there's no Access: pretend to be one of two people (switch on /welcome).
		email = event.cookies.get('dev_as') ?? 'you@dev.local';
	} else {
		email = await accessEmail(
			event.request.headers.get('cf-access-jwt-assertion'),
			env.ACCESS_TEAM_DOMAIN,
			env.ACCESS_AUD
		);
	}
	if (!email) error(403, 'Sign in through Cloudflare Access');

	await migrate(env.DB);

	const { results: people } = await env.DB.prepare('SELECT * FROM people ORDER BY id').all<Person>();
	event.locals.db = env.DB;
	event.locals.email = email;
	event.locals.people = people;
	event.locals.person = people.find((p) => p.email === email) ?? null;

	if (!event.locals.person && event.url.pathname !== '/welcome') redirect(303, '/welcome');

	return resolve(event);
};
