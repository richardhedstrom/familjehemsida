// Google Kalender med skrivrätt. Varje boende kopplar sin egen kalender.
// Behörigheter: händelser i kalendrar man äger + listan över kalendrar (för att välja en).
import { env } from '$env/dynamic/private';
import { db } from './db.js';

export const GCAL_SCOPES = [
	'https://www.googleapis.com/auth/calendar.events.owned',
	'https://www.googleapis.com/auth/calendar.calendarlist.readonly'
];
const API = env.GCAL_API_TEST || 'https://www.googleapis.com/calendar/v3'; // testvariabel för lokal provning
const TOKEN_URL = env.GCAL_TOKEN_TEST || 'https://oauth2.googleapis.com/token';
export const JOBB_TAG = 'jobbsynk'; // kopior från jobbkalendern (Apps Script) – får inte tas bort här

export const getLink = (userId) => db.prepare('SELECT * FROM google_cal WHERE user_id = ?').get(userId);

export function saveLink(userId, tokens, email) {
	const exp = Date.now() + (tokens.expires_in ?? 3600) * 1000 - 60000;
	db.prepare(
		`INSERT INTO google_cal (user_id, refresh_token, access_token, expires_at, account_email) VALUES (?, ?, ?, ?, ?)
		 ON CONFLICT(user_id) DO UPDATE SET refresh_token = COALESCE(excluded.refresh_token, refresh_token),
		   access_token = excluded.access_token, expires_at = excluded.expires_at, account_email = excluded.account_email`
	).run(userId, tokens.refresh_token, tokens.access_token, exp, email);
}

export async function unlink(userId) {
	const l = getLink(userId);
	db.prepare('DELETE FROM google_cal WHERE user_id = ?').run(userId);
	if (l?.refresh_token) await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(l.refresh_token)}`, { method: 'POST' }).catch(() => {});
	cache.delete(userId);
}

class GcalError extends Error {}

async function token(l) {
	if (l.access_token && l.expires_at > Date.now()) return l.access_token;
	const res = await fetch(TOKEN_URL, {
		method: 'POST',
		headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
		body: new URLSearchParams({
			client_id: env.GOOGLE_CLIENT_ID,
			client_secret: env.GOOGLE_CLIENT_SECRET,
			refresh_token: l.refresh_token,
			grant_type: 'refresh_token'
		})
	});
	const j = await res.json().catch(() => ({}));
	if (!res.ok) {
		if (j.error === 'invalid_grant') throw new GcalError('Kopplingen till Google Kalender har gått ut. Koppla igen under Familjen.');
		throw new GcalError(`Google svarade ${res.status}`);
	}
	l.access_token = j.access_token;
	l.expires_at = Date.now() + j.expires_in * 1000 - 60000;
	db.prepare('UPDATE google_cal SET access_token = ?, expires_at = ? WHERE user_id = ?').run(l.access_token, l.expires_at, l.user_id);
	return l.access_token;
}

async function api(l, path, opts = {}) {
	const res = await fetch(API + path, {
		...opts,
		headers: { Authorization: `Bearer ${await token(l)}`, 'Content-Type': 'application/json', ...(opts.headers ?? {}) },
		signal: AbortSignal.timeout(15000)
	});
	if (res.status === 204 || res.status === 410) return null; // 410 = redan borttagen
	const j = await res.json().catch(() => ({}));
	if (!res.ok) throw new GcalError(j.error?.message ? `Google: ${j.error.message}` : `Google svarade ${res.status}`);
	return j;
}

/** Kalendrar man äger (bara de går att skriva i med vår behörighet). */
export async function ownedCalendars(userId) {
	const l = getLink(userId);
	if (!l) return [];
	const j = await api(l, '/users/me/calendarList?minAccessRole=owner&maxResults=100');
	return (j.items ?? []).map((c) => ({ id: c.id, name: c.summaryOverride ?? c.summary, primary: !!c.primary, color: c.backgroundColor }));
}

export function chooseCalendar(userId, id, name, color) {
	if (!name || name.includes('@')) name = 'Huvudkalender'; // huvudkalendern heter som e-postadressen
	db.prepare('UPDATE google_cal SET calendar_id = ?, calendar_name = ?, color = ? WHERE user_id = ?').run(id, name, color ?? null, userId);
	cache.delete(userId);
}

const cache = new Map(); // userId -> { at, key, items }
const TTL = 2 * 60000;
export const clearCache = (userId) => cache.delete(userId);

const isJobb = (ev) => {
	const p = { ...(ev.extendedProperties?.private ?? {}), ...(ev.extendedProperties?.shared ?? {}) };
	return Object.keys(p).some((k) => k === JOBB_TAG || k === JOBB_TAG + '_fp');
};

/** Händelser i den valda kalendern, med id så att de kan tas bort. */
export async function listEvents(l, from, to) {
	const key = `${from.getTime()}|${to.getTime()}|${l.calendar_id}`;
	const c = cache.get(l.user_id);
	if (c && c.key === key && Date.now() - c.at < TTL) return c.items;
	const items = [];
	let pageToken = '';
	do {
		const q = new URLSearchParams({ timeMin: from.toISOString(), timeMax: to.toISOString(), singleEvents: 'true', orderBy: 'startTime', maxResults: '250' });
		if (pageToken) q.set('pageToken', pageToken);
		const j = await api(l, `/calendars/${encodeURIComponent(l.calendar_id)}/events?${q}`);
		for (const ev of j.items ?? []) {
			if (ev.status === 'cancelled') continue;
			const allDay = !!ev.start?.date;
			items.push({
				title: ev.summary ?? 'Upptagen',
				location: ev.location ?? null,
				allDay,
				start: allDay ? ev.start.date : new Date(ev.start.dateTime).getTime(),
				end: allDay ? ev.end.date : new Date(ev.end.dateTime).getTime(),
				g: {
					uid: l.user_id,
					id: ev.id,
					series: ev.recurringEventId ?? null,
					jobb: isJobb(ev),
					// Inbjudan från någon annan: att ta bort den här tar bara bort den ur egen kalender
					invited: ev.organizer && !ev.organizer.self
				}
			});
		}
		pageToken = j.nextPageToken ?? '';
	} while (pageToken && items.length < 1000);
	cache.set(l.user_id, { at: Date.now(), key, items });
	return items;
}

/** Skapar en händelse. `allDay`: start/end som 'YYYY-MM-DD' (end exklusivt). Annars lokala 'YYYY-MM-DDTHH:MM'. */
export async function createEvent(userId, { title, location, allDay, start, end, recur }) {
	const l = getLink(userId);
	if (!l?.calendar_id) throw new GcalError('Välj först vilken Google-kalender nya händelser ska hamna i (Familjen → Mina kalendrar).');
	const tz = 'Europe/Stockholm';
	const body = {
		summary: title,
		location: location || undefined,
		start: allDay ? { date: start } : { dateTime: start + ':00', timeZone: tz },
		end: allDay ? { date: end } : { dateTime: end + ':00', timeZone: tz }
	};
	if (recur && ['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].includes(recur.freq)) {
		body.recurrence = [`RRULE:FREQ=${recur.freq}${recur.count ? `;COUNT=${recur.count}` : ''}`];
	}
	const ev = await api(l, `/calendars/${encodeURIComponent(l.calendar_id)}/events`, { method: 'POST', body: JSON.stringify(body) });
	cache.delete(userId);
	return ev;
}

/** Tar bort en förekomst (`id`) eller hela serien (`series`). Jobbkopior vägras. */
export async function deleteEvent(userId, { id, series, whole }) {
	const l = getLink(userId);
	if (!l?.calendar_id) throw new GcalError('Ingen Google-kalender kopplad');
	const cal = encodeURIComponent(l.calendar_id);
	const target = whole && series ? series : id;
	const ev = await api(l, `/calendars/${cal}/events/${encodeURIComponent(target)}`);
	if (!ev) return; // redan borttagen
	if (isJobb(ev)) throw new GcalError('Det här är en kopia från jobbkalendern. Ta bort den i jobbkalendern i stället.');
	await api(l, `/calendars/${cal}/events/${encodeURIComponent(target)}?sendUpdates=none`, { method: 'DELETE' });
	cache.delete(userId);
}

/** Pekar iCal-adressen på samma Google-kalender som den kopplade? (Då läses den via API:t i stället.) */
export function sameCalendar(icalUrl, calendarId) {
	if (!icalUrl || !calendarId) return false;
	const u = icalUrl.toLowerCase();
	return u.includes(encodeURIComponent(calendarId).toLowerCase()) || u.includes(calendarId.toLowerCase());
}
