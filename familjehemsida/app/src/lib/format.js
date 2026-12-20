const df = new Intl.DateTimeFormat('sv-SE', { day: 'numeric', month: 'long', year: 'numeric' });
const dfShort = new Intl.DateTimeFormat('sv-SE', { day: 'numeric', month: 'short' });

export const fmtDate = (d) => (d ? df.format(typeof d === 'number' ? new Date(d * 1000) : new Date(d)) : '');
export const fmtShort = (d) => (d ? dfShort.format(typeof d === 'number' ? new Date(d * 1000) : new Date(d)) : '');

export function relative(ts) {
	const s = Math.floor(Date.now() / 1000) - ts;
	if (s < 60) return 'nyss';
	if (s < 3600) return `${Math.floor(s / 60)} min sedan`;
	if (s < 86400) return `${Math.floor(s / 3600)} tim sedan`;
	if (s < 7 * 86400) return `${Math.floor(s / 86400)} d sedan`;
	return fmtShort(ts);
}

export function greeting() {
	const h = new Date().getHours();
	if (h < 5) return 'God natt';
	if (h < 10) return 'God morgon';
	if (h < 18) return 'Hej';
	return 'God kväll';
}

export function dueLabel(date) {
	if (!date) return null;
	const today = new Date();
	today.setHours(0, 0, 0, 0);
	const d = new Date(date + 'T00:00:00');
	const diff = Math.round((d - today) / 86400000);
	if (diff < 0) return { text: `${-diff} d sen`, tone: 'late' };
	if (diff === 0) return { text: 'Idag', tone: 'soon' };
	if (diff === 1) return { text: 'Imorgon', tone: 'soon' };
	if (diff < 7) return { text: d.toLocaleDateString('sv-SE', { weekday: 'long' }), tone: 'normal' };
	return { text: fmtShort(date), tone: 'normal' };
}
