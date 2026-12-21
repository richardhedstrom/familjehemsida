import { db } from './db.js';

const COLORS = ['#2f5741', '#2563eb', '#7c3aed', '#db2777', '#dc2626', '#d97836', '#ca8a04', '#0d9488', '#475569'];
export const randomColor = () => COLORS[Math.floor(Math.random() * COLORS.length)];

export function uniqueUsername(base) {
	const clean = (base || 'gast').toLowerCase().normalize('NFD').replace(/[^a-z0-9._-]/g, '').slice(0, 24) || 'gast';
	let name = clean.length >= 2 ? clean : clean + '1';
	for (let i = 2; db.prepare('SELECT 1 FROM users WHERE username = ?').get(name); i++) name = `${clean}${i}`;
	return name;
}
