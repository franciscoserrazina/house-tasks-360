import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals }) => ({
	me: locals.person ?? { id: 0, name: '', color: '#8a8a86', email: locals.email },
	people: locals.people.map(({ id, name, color }) => ({ id, name, color }))
});
