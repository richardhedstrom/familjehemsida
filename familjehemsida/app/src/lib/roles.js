// Delas mellan server och klient.
export const ROLES = {
	admin: 'Admin',
	boende: 'Boende',
	familj: 'Familj',
	gast: 'Gäst'
};
export const isResident = (u) => u?.role === 'admin' || u?.role === 'boende';
export const isAdmin = (u) => u?.role === 'admin';
/** Hör till huset: de som bor här plus barnen (Familj). Familj ser inte det som bara är för boende. */
export const isHouse = (u) => isResident(u) || u?.role === 'familj';
export const HOUSE_ROLES = ['admin', 'boende', 'familj'];

/** Sökvägar som bara boende får se. */
export const RESIDENT_ONLY = ['/listor', '/praktiskt', '/hemma', '/kalender', '/resor', '/api/ha'];
export const residentOnly = (path) => RESIDENT_ONLY.some((p) => path === p || path.startsWith(p + '/'));
