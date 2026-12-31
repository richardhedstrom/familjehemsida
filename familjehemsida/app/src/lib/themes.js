// Färgteman. Varje tema byter ut färgskalorna moss (huvudfärg), sand (bakgrund) och ember (accent).
export const THEMES = {
	mossa: { name: 'Mossa', line: 'Nuvarande: skogsgrönt och höstigt', swatch: ['#2f5741', '#f5eee3', '#d97836'], meta: '#2f5741' },
	tradgard: { name: 'Trädgården', line: 'Ljust lövgrönt, gräddvitt och hallon. Odlingarna och bärbuskarna.', swatch: ['#4a7a2d', '#fdf3df', '#d33a62'], meta: '#3d6526' },
	delsjon: { name: 'Delsjön', line: 'Sjöblått, sand och sommarsol. Badet och bryggan.', swatch: ['#28637e', '#f6f1e6', '#f6a623'], meta: '#235368' },
	hagen: { name: 'Hästhagen', line: 'Havre, sadelbrunt och himmelsblått. Ängarna, hästarna och golfbanan.', swatch: ['#94602b', '#f8f1e4', '#4677e4'], meta: '#784e25' }
};
export const themeKey = (v) => (v && THEMES[v] ? v : 'mossa');
