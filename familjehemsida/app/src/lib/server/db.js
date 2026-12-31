import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { env } from '$env/dynamic/private';

export const DATA_DIR = path.resolve(env.DATA_DIR || './data');
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

export const db = new Database(path.join(DATA_DIR, 'familj.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

/** Migrationer körs i ordning; index = version. */
const migrations = [
	`
	CREATE TABLE users (
		id INTEGER PRIMARY KEY,
		username TEXT NOT NULL UNIQUE COLLATE NOCASE,
		name TEXT NOT NULL,
		password_hash TEXT NOT NULL,
		color TEXT NOT NULL DEFAULT '#2f5741',
		is_admin INTEGER NOT NULL DEFAULT 0,
		created_at INTEGER NOT NULL DEFAULT (unixepoch())
	);
	CREATE TABLE sessions (
		id TEXT PRIMARY KEY,
		user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		expires_at INTEGER NOT NULL
	);
	CREATE TABLE lists (
		id INTEGER PRIMARY KEY,
		title TEXT NOT NULL,
		emoji TEXT NOT NULL DEFAULT '📝',
		created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
		created_at INTEGER NOT NULL DEFAULT (unixepoch())
	);
	CREATE TABLE items (
		id INTEGER PRIMARY KEY,
		list_id INTEGER NOT NULL REFERENCES lists(id) ON DELETE CASCADE,
		text TEXT NOT NULL,
		done INTEGER NOT NULL DEFAULT 0,
		done_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
		done_at INTEGER,
		assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
		due_date TEXT,
		created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
		created_at INTEGER NOT NULL DEFAULT (unixepoch())
	);
	CREATE INDEX items_list ON items(list_id);
	CREATE TABLE stories (
		id INTEGER PRIMARY KEY,
		title TEXT NOT NULL,
		place TEXT,
		trip_date TEXT,
		body TEXT NOT NULL DEFAULT '',
		cover TEXT,
		author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
		created_at INTEGER NOT NULL DEFAULT (unixepoch()),
		updated_at INTEGER NOT NULL DEFAULT (unixepoch())
	);
	CREATE TABLE images (
		id INTEGER PRIMARY KEY,
		file TEXT NOT NULL UNIQUE,
		width INTEGER,
		height INTEGER,
		uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
		created_at INTEGER NOT NULL DEFAULT (unixepoch())
	);
	CREATE TABLE notes (
		id INTEGER PRIMARY KEY,
		title TEXT NOT NULL,
		body TEXT NOT NULL DEFAULT '',
		pinned INTEGER NOT NULL DEFAULT 0,
		author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
		updated_at INTEGER NOT NULL DEFAULT (unixepoch())
	);
	CREATE TABLE links (
		id INTEGER PRIMARY KEY,
		title TEXT NOT NULL,
		url TEXT NOT NULL,
		category TEXT NOT NULL DEFAULT 'Övrigt',
		description TEXT,
		added_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
		created_at INTEGER NOT NULL DEFAULT (unixepoch())
	);
	`,
	`
	ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'boende';
	ALTER TABLE users ADD COLUMN status TEXT NOT NULL DEFAULT 'active';
	ALTER TABLE users ADD COLUMN email TEXT;
	ALTER TABLE users ADD COLUMN google_sub TEXT;
	ALTER TABLE users ADD COLUMN avatar_url TEXT;
	ALTER TABLE users ADD COLUMN last_seen INTEGER;
	CREATE UNIQUE INDEX users_google ON users(google_sub) WHERE google_sub IS NOT NULL;
	CREATE INDEX users_email ON users(email COLLATE NOCASE);
	UPDATE users SET role = 'admin' WHERE is_admin = 1;
	CREATE TABLE invites (
		id INTEGER PRIMARY KEY,
		token TEXT NOT NULL UNIQUE,
		name TEXT,
		role TEXT NOT NULL DEFAULT 'gast',
		uses_left INTEGER NOT NULL DEFAULT 1,
		created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
		created_at INTEGER NOT NULL DEFAULT (unixepoch()),
		expires_at INTEGER NOT NULL
	);
	CREATE TABLE house_photos (
		id INTEGER PRIMARY KEY,
		url TEXT NOT NULL,
		caption TEXT,
		sort INTEGER NOT NULL DEFAULT 0,
		created_at INTEGER NOT NULL DEFAULT (unixepoch())
	);
	CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT);
	`,
	`
	CREATE TABLE story_images (
		id INTEGER PRIMARY KEY,
		story_id INTEGER NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
		url TEXT NOT NULL,
		width INTEGER,
		height INTEGER,
		sort INTEGER NOT NULL DEFAULT 0
	);
	CREATE INDEX story_images_story ON story_images(story_id, sort);
	CREATE TABLE likes (
		story_id INTEGER NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
		user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		created_at INTEGER NOT NULL DEFAULT (unixepoch()),
		PRIMARY KEY (story_id, user_id)
	);
	CREATE TABLE comments (
		id INTEGER PRIMARY KEY,
		story_id INTEGER NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
		user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
		body TEXT NOT NULL,
		created_at INTEGER NOT NULL DEFAULT (unixepoch())
	);
	CREATE INDEX comments_story ON comments(story_id, created_at);
	CREATE TABLE push_subs (
		id INTEGER PRIMARY KEY,
		user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		endpoint TEXT NOT NULL UNIQUE,
		p256dh TEXT NOT NULL,
		auth TEXT NOT NULL,
		created_at INTEGER NOT NULL DEFAULT (unixepoch())
	);
	ALTER TABLE users ADD COLUMN notify_posts INTEGER NOT NULL DEFAULT 1;
	ALTER TABLE users ADD COLUMN notify_comments INTEGER NOT NULL DEFAULT 1;
	ALTER TABLE users ADD COLUMN ical_url TEXT;
	ALTER TABLE items ADD COLUMN section TEXT;
	ALTER TABLE lists ADD COLUMN kind TEXT NOT NULL DEFAULT 'todo';
	`,
	`
	CREATE TABLE energy_readings (ts INTEGER PRIMARY KEY, kwh REAL NOT NULL);
	CREATE TABLE spot_prices (ts INTEGER PRIMARY KEY, dur INTEGER NOT NULL, sek REAL NOT NULL);
	`,
	`
	CREATE TABLE calendars (
		id INTEGER PRIMARY KEY,
		user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		name TEXT NOT NULL,
		url TEXT NOT NULL,
		color TEXT NOT NULL
	);
	INSERT INTO calendars (user_id, name, url, color)
		SELECT id, 'Privat', ical_url, color FROM users WHERE ical_url IS NOT NULL AND ical_url != '';
	`,
	// Mätarvärden loggade före 0.5.1 kom från fel hushåll. Radera och ignorera all HA-historik före nu.
	`
	DELETE FROM energy_readings;
	INSERT OR REPLACE INTO settings (key, value) VALUES ('meter_since', CAST(strftime('%s', 'now') AS TEXT));
	`,
	`
	ALTER TABLE likes ADD COLUMN emoji TEXT NOT NULL DEFAULT '❤️';
	ALTER TABLE images ADD COLUMN poster TEXT;
	ALTER TABLE story_images ADD COLUMN poster TEXT;
	`,
	// Google Kalender med skrivrätt (en koppling per person)
	`
	CREATE TABLE google_cal (
		user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
		refresh_token TEXT NOT NULL,
		access_token TEXT,
		expires_at INTEGER,
		account_email TEXT,
		calendar_id TEXT,
		calendar_name TEXT,
		color TEXT
	);
	`,
	// Personliga länkar, mejlnotiser och "nytt sedan sist"
	`
	CREATE TABLE login_links (
		id INTEGER PRIMARY KEY,
		user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		token TEXT NOT NULL UNIQUE,
		created_at INTEGER NOT NULL DEFAULT (unixepoch()),
		expires_at INTEGER NOT NULL,
		last_used INTEGER,
		uses INTEGER NOT NULL DEFAULT 0
	);
	ALTER TABLE users ADD COLUMN notify_email INTEGER NOT NULL DEFAULT 1;
	ALTER TABLE users ADD COLUMN seen_feed_at INTEGER;
	ALTER TABLE users ADD COLUMN mailed_at INTEGER;
	CREATE TABLE mail_queue (
		id INTEGER PRIMARY KEY,
		user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		kind TEXT NOT NULL,
		story_id INTEGER REFERENCES stories(id) ON DELETE CASCADE,
		actor TEXT,
		text TEXT,
		created_at INTEGER NOT NULL DEFAULT (unixepoch())
	);
	ALTER TABLE users ADD COLUMN seen_prev_at INTEGER;
	ALTER TABLE stories ADD COLUMN notified_at INTEGER;
	UPDATE users SET seen_feed_at = unixepoch(), seen_prev_at = unixepoch();
	UPDATE stories SET notified_at = created_at;
	`,
	// Album och synlighet
	`
	CREATE TABLE albums (
		id INTEGER PRIMARY KEY,
		title TEXT NOT NULL,
		emoji TEXT,
		description TEXT,
		visibility TEXT NOT NULL DEFAULT 'alla',
		sort INTEGER NOT NULL DEFAULT 0,
		created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
		created_at INTEGER NOT NULL DEFAULT (unixepoch())
	);
	INSERT INTO albums (id, title, emoji, description, visibility, sort) VALUES (1, 'Vad händer på Gundla mosse', '🌿', 'Vardag, huset och allt däremellan.', 'alla', 0);
	ALTER TABLE stories ADD COLUMN album_id INTEGER NOT NULL DEFAULT 1;
	CREATE INDEX stories_album ON stories(album_id, id);
	`,
	// Utkorgen i telefonen skickar samma inlägg igen om svaret inte kom fram: client_id gör det idempotent
	`
	ALTER TABLE stories ADD COLUMN client_id TEXT;
	CREATE UNIQUE INDEX stories_client ON stories(client_id) WHERE client_id IS NOT NULL;
	`,
	// Resan live: album kopplat till en resa i HA, gissningar och "följ resan"
	`
	ALTER TABLE albums ADD COLUMN trip_uid TEXT;
	ALTER TABLE albums ADD COLUMN trip_cache TEXT;
	CREATE TABLE polls (
		id INTEGER PRIMARY KEY,
		album_id INTEGER NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
		question TEXT NOT NULL,
		options TEXT NOT NULL,
		answer INTEGER,
		created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
		created_at INTEGER NOT NULL DEFAULT (unixepoch())
	);
	CREATE TABLE poll_votes (
		poll_id INTEGER NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
		user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		choice INTEGER NOT NULL,
		created_at INTEGER NOT NULL DEFAULT (unixepoch()),
		PRIMARY KEY (poll_id, user_id)
	);
	CREATE TABLE album_follows (
		album_id INTEGER NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
		user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		last_mailed_at INTEGER NOT NULL DEFAULT (unixepoch()),
		PRIMARY KEY (album_id, user_id)
	);
	`,
	// Mallar för packlista och "innan vi åker" som kopieras till varje resa. Packlistans innehåll
	// hämtas en gång från HA-listan "Packmall" (se packing.js), så att det personliga inte ligger i koden.
	`
	ALTER TABLE lists ADD COLUMN template INTEGER NOT NULL DEFAULT 0;
	ALTER TABLE lists ADD COLUMN trip_uid TEXT;
	ALTER TABLE lists ADD COLUMN from_template INTEGER;
	ALTER TABLE items ADD COLUMN due_offset INTEGER;
	INSERT INTO lists (title, emoji, kind, template) VALUES ('Packlista', '🧳', 'pack', 1);
	INSERT INTO lists (title, emoji, kind, template) VALUES ('Innan vi åker', '✅', 'todo', 1);
	INSERT INTO items (list_id, text, due_offset) VALUES ((SELECT id FROM lists WHERE template = 1 AND kind = 'todo'), 'Kolla att passen gäller 6 månader efter hemresan', -60);
	INSERT INTO items (list_id, text, due_offset) VALUES ((SELECT id FROM lists WHERE template = 1 AND kind = 'todo'), 'Kolla om det behövs vaccin', -45);
	INSERT INTO items (list_id, text, due_offset) VALUES ((SELECT id FROM lists WHERE template = 1 AND kind = 'todo'), 'Växla valuta', -14);
	INSERT INTO items (list_id, text, due_offset) VALUES ((SELECT id FROM lists WHERE template = 1 AND kind = 'todo'), 'Kolla saldo på kortet och att det fungerar utomlands', -7);
	INSERT INTO items (list_id, text, due_offset) VALUES ((SELECT id FROM lists WHERE template = 1 AND kind = 'todo'), 'Be någon titta till huset och posten', -7);
	INSERT INTO items (list_id, text, due_offset) VALUES ((SELECT id FROM lists WHERE template = 1 AND kind = 'todo'), 'Märk väskorna', -2);
	INSERT INTO items (list_id, text, due_offset) VALUES ((SELECT id FROM lists WHERE template = 1 AND kind = 'todo'), 'Checka in online', -1);
	INSERT INTO items (list_id, text, due_offset) VALUES ((SELECT id FROM lists WHERE template = 1 AND kind = 'todo'), 'Skriv ut biljetter och ladda ner bokningar offline', -1);
	INSERT INTO items (list_id, text, due_offset) VALUES ((SELECT id FROM lists WHERE template = 1 AND kind = 'todo'), 'Sänk värmen och sätt huset i borta-läge', -1);
	INSERT INTO items (list_id, text, due_offset) VALUES ((SELECT id FROM lists WHERE template = 1 AND kind = 'todo'), 'Töm kylen och ta ut soporna', 0);
	INSERT INTO items (list_id, text, due_offset) VALUES ((SELECT id FROM lists WHERE template = 1 AND kind = 'todo'), 'Lås och larma', 0);
	`,
	// Bilder: varje inlägg väljer själv vem som ser det (alla inbjudna eller bara familjen), utöver albumets nivå
	`
	ALTER TABLE stories ADD COLUMN visibility TEXT NOT NULL DEFAULT 'alla';
	`,
	// Varsin packlista + resor som inte blir berättelser
	`
	ALTER TABLE lists ADD COLUMN owner_id INTEGER;
	UPDATE albums SET visibility = 'boende'
	 WHERE trip_uid IS NOT NULL AND trip_uid != '-' AND visibility = 'huset'
	   AND NOT EXISTS (SELECT 1 FROM stories s WHERE s.album_id = albums.id);
	`,
	// Temat Huset blir allas (Richard 2026-12-31)
	`DELETE FROM settings WHERE key = 'tema';`,
	// Hästhagen blir allas (Richard 2026-12-31)
	`DELETE FROM settings WHERE key = 'tema';`,
	// Fyra ringar: ny ring Nära. Listor är "Vi två" tills ni delar dem med huset.
	`ALTER TABLE lists ADD COLUMN visibility TEXT NOT NULL DEFAULT 'boende';`
];

export function getSetting(key, fallback = null) {
	return db.prepare('SELECT value FROM settings WHERE key = ?').get(key)?.value ?? fallback;
}
export function setSetting(key, value) {
	db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, value);
}

const version = db.pragma('user_version', { simple: true });
for (let v = version; v < migrations.length; v++) {
	db.transaction(() => {
		db.exec(migrations[v]);
		db.pragma(`user_version = ${v + 1}`);
	})();
}
