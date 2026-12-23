import adapter from '@sveltejs/adapter-node';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	compilerOptions: {
		warningFilter: (w) => !['const_tag_deprecated', 'legacy_action', 'actions_deprecated', 'a11y_autofocus', 'state_referenced_locally'].includes(w.code) && !w.message.startsWith('Actions (')
	},
	kit: {
		adapter: adapter({ out: 'build' }),
		csrf: { trustedOrigins: [] },
		serviceWorker: { register: true },
		version: { pollInterval: 120000 }
	}
};

export default config;
