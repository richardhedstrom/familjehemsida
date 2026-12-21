// Väderförhållanden från HA → svensk text + ikonnamn.
export const COND = {
	'clear-night': ['Klart', 'moon'],
	cloudy: ['Mulet', 'cloud'],
	exceptional: ['Extremt väder', 'alert'],
	fog: ['Dimma', 'fog'],
	hail: ['Hagel', 'hail'],
	lightning: ['Åska', 'bolt'],
	'lightning-rainy': ['Åskregn', 'bolt'],
	partlycloudy: ['Halvklart', 'cloudsun'],
	pouring: ['Skyfall', 'rain'],
	rainy: ['Regn', 'rain'],
	snowy: ['Snö', 'snow'],
	'snowy-rainy': ['Snöblandat regn', 'snow'],
	sunny: ['Soligt', 'sun'],
	windy: ['Blåsigt', 'wind'],
	'windy-variant': ['Blåsigt', 'wind']
};
export const condText = (c) => COND[c]?.[0] ?? c ?? '';
export const condIcon = (c) => COND[c]?.[1] ?? 'cloud';
