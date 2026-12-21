// Delas mellan server och klient.
export const ROLES = {
	admin: 'Admin',
	boende: 'Boende',
	gast: 'Gäst'
};
export const isResident = (u) => u?.role === 'admin' || u?.role === 'boende';
export const isAdmin = (u) => u?.role === 'admin';

/** Sökvägar som bara boende får se. */
export const RESIDENT_ONLY = ['/listor', '/praktiskt', '/berattelser/ny', '/api/upload'];
export const residentOnly = (path) =>
	RESIDENT_ONLY.some((p) => path === p || path.startsWith(p + '/')) || /^\/berattelser\/\d+\/redigera/.test(path);
