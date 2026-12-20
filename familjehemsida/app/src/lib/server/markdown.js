import { Marked } from 'marked';

const esc = (s) =>
	s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const safeUrl = (u) => (/^(https?:|mailto:|\/)/i.test(u ?? '') ? u : '#');

const marked = new Marked({ gfm: true, breaks: true });
marked.use({
	renderer: {
		html({ text }) {
			return esc(text);
		},
		link({ href, title, tokens }) {
			const text = this.parser.parseInline(tokens);
			const ext = /^https?:/i.test(href);
			return `<a href="${esc(safeUrl(href))}"${title ? ` title="${esc(title)}"` : ''}${
				ext ? ' target="_blank" rel="noopener noreferrer"' : ''
			}>${text}</a>`;
		},
		image({ href, title, text }) {
			const src = safeUrl(href);
			const full = src.replace(/_t\.webp$/, '.webp');
			return `<figure><a href="${esc(full)}" target="_blank"><img src="${esc(src)}" alt="${esc(text)}" loading="lazy"></a>${
				text ? `<figcaption>${esc(text)}</figcaption>` : ''
			}</figure>`;
		}
	}
});

export function md(src) {
	return marked.parse(src ?? '');
}
