// Hjälpfunktioner för resor, delas mellan sidorna.
const D = (s) => new Date(s + 'T12:00:00');
export const daysUntil = (s) => {
	const t = new Date();
	t.setHours(12, 0, 0, 0);
	return Math.round((D(s) - t) / 86400000);
};
export const fmtDay = (s, opts = { weekday: 'short', day: 'numeric', month: 'short' }) => D(s).toLocaleDateString('sv-SE', opts);
export function fmtRange(a, b) {
	if (!b || a === b) return fmtDay(a, { day: 'numeric', month: 'long', year: 'numeric' });
	const A = D(a), B = D(b);
	const sameYear = A.getFullYear() === B.getFullYear();
	const left = A.toLocaleDateString('sv-SE', { day: 'numeric', month: A.getMonth() === B.getMonth() && sameYear ? undefined : 'short' });
	return `${left} – ${B.toLocaleDateString('sv-SE', { day: 'numeric', month: 'short', year: 'numeric' })}`;
}
export function countdown(t) {
	const n = daysUntil(t.start);
	if (n > 1) return `om ${n} dagar`;
	if (n === 1) return 'imorgon';
	if (n === 0) return 'idag';
	return 'pågår nu';
}
export const nights = (a, b) => Math.round((D(b) - D(a)) / 86400000);
