// Färgteman. Varje tema byter ut färgskalorna moss (huvudfärg), sand (bakgrund) och ember (accent).
export const THEMES = {
	huset: { name: 'Huset', line: 'Som huset i sommarsol: vitt, takrött och himmelsblått.', swatch: ['#a8222b', '#eef5fb', '#2b8de0'], meta: '#a8222b' },
	mossa: { name: 'Mossa', line: 'Det förra: skogsgrönt och höstigt', swatch: ['#2f5741', '#f5eee3', '#d97836'], meta: '#2f5741' },
	tradgard: { name: 'Trädgården', line: 'Ljust lövgrönt, gräddvitt och hallon. Odlingarna och bärbuskarna.', swatch: ['#4a7a2d', '#fdf3df', '#d33a62'], meta: '#3d6526' },
	delsjon: { name: 'Delsjön', line: 'Sjöblått, sand och sommarsol. Badet och bryggan.', swatch: ['#28637e', '#f6f1e6', '#f6a623'], meta: '#235368' },
	hagen: { name: 'Hästhagen', line: 'Honung, smörgult och sommarhimmel. Ängarna, hästarna och golfbanan.', swatch: ['#a85a17', '#fff4dc', '#2b8de0'], meta: '#a85a17' }
};
export const themeKey = (v) => (v && THEMES[v] ? v : 'huset');
