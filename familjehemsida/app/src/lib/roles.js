// Delas mellan server och klient.
// Fyra ringar, inifrån och ut. Varje ring ser också allt som delas med ringarna längre ut.
//   Vi två  (admin, boende) – ni som bor här och styr sidan
//   Huset   (familj)        – barnen som bor hemma
//   Nära    (nara)          – övriga barn, barnbarn, syskon och närmaste vänner
//   Vänner  (gast)          – övriga vänner och bekanta
export const ROLES = {
	admin: 'Vi två (admin)',
	boende: 'Vi två',
	familj: 'Huset',
	nara: 'Nära',
	gast: 'Vänner'
};
/** Kort förklaring per ring, för den som väljer. */
export const ROLE_HINT = {
	admin: 'Ser och styr allt',
	boende: 'Ser allt: kalender, inköp, resplaner och huset',
	familj: 'Barnen som bor hemma. Ser det ni delar med huset, och listor ni delat med dem',
	nara: 'Övriga barn, barnbarn, syskon och närmaste vänner',
	gast: 'Övriga vänner och bekanta. Ser bara det ni delar med alla'
};
export const isResident = (u) => u?.role === 'admin' || u?.role === 'boende';
export const isAdmin = (u) => u?.role === 'admin';
/** Hör till huset: de som bor här plus barnen. */
export const isHouse = (u) => isResident(u) || u?.role === 'familj';
export const HOUSE_ROLES = ['admin', 'boende', 'familj'];

/** Vem ser det här? Samma fyra svar överallt. Värdena är de som sparas. */
export const AUDIENCE = [
	{ v: 'boende', label: 'Vi två', hint: 'Bara vi två som bor här' },
	{ v: 'huset', label: 'Huset', hint: 'Vi två och barnen som bor hemma' },
	{ v: 'nara', label: 'Nära', hint: 'Huset plus släkt och närmaste vänner' },
	{ v: 'alla', label: 'Alla', hint: 'Alla vi har bjudit in, även övriga vänner' }
];
export const audienceLabel = (v) => AUDIENCE.find((a) => a.v === v)?.label ?? 'Alla';

/** Synlighetsnivåer en användare får se. */
export function levels(user) {
	if (isResident(user)) return ['alla', 'nara', 'huset', 'boende'];
	if (user?.role === 'familj') return ['alla', 'nara', 'huset'];
	if (user?.role === 'nara') return ['alla', 'nara'];
	return ['alla'];
}

/** Sökvägar som bara ni två får se. */
export const RESIDENT_ONLY = ['/praktiskt', '/hemma', '/kalender', '/api/ha'];
export const residentOnly = (path) => RESIDENT_ONLY.some((p) => path === p || path.startsWith(p + '/'));
/** Sökvägar för huset (listor: barnen ser bara de listor som delats med huset). */
export const HOUSE_ONLY = ['/listor'];
export const houseOnly = (path) => HOUSE_ONLY.some((p) => path === p || path.startsWith(p + '/'));
