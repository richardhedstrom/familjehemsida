export const SECTIONS = ['Mataffär', 'Bygghandel', 'Nätet', 'Övrigt'];
export const SECTION_EMOJI = { Mataffär: '🥦', Bygghandel: '🔨', Nätet: '📦', Övrigt: '🛍️' };
export const PACK_SECTIONS = ['Dokument och pengar', 'Kläder och skor', 'Hygien och apotek', 'Teknik', 'Sport och strand', 'Övrigt'];
export const PACK_EMOJI = { 'Dokument och pengar': '🛂', 'Kläder och skor': '👕', 'Hygien och apotek': '🧴', Teknik: '🔌', 'Sport och strand': '🤿', Övrigt: '🎒' };
export const sectionsFor = (kind) => (kind === 'pack' ? PACK_SECTIONS : kind === 'shopping' ? SECTIONS : null);
export const emojiFor = (kind) => (kind === 'pack' ? PACK_EMOJI : SECTION_EMOJI);
export const offsetLabel = (n) => (n == null ? '' : n === 0 ? 'Avresedagen' : n < 0 ? `${-n} ${n === -1 ? 'dag' : 'dagar'} före` : `${n} ${n === 1 ? 'dag' : 'dagar'} efter avresan`);
