export function excerpt(md, n = 160) {
	const t = (md ?? '')
		.replace(/!\[[^\]]*\]\([^)]*\)/g, '')
		.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
		.replace(/[#>*_`~-]/g, '')
		.replace(/\s+/g, ' ')
		.trim();
	return t.length > n ? t.slice(0, n).replace(/\s\S*$/, '') + '…' : t;
}
