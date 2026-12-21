<script>
	import { Sun, Moon, Cloud, CloudSun, CloudRain, CloudSnow, CloudFog, CloudLightning, CloudHail, Wind, TriangleAlert } from '@lucide/svelte';
	import { condIcon } from '$lib/weather.js';
	let { cond, size = 24, class: cls = '' } = $props();
	const map = { sun: Sun, moon: Moon, cloud: Cloud, cloudsun: CloudSun, rain: CloudRain, snow: CloudSnow, fog: CloudFog, bolt: CloudLightning, hail: CloudHail, wind: Wind, alert: TriangleAlert };
	const Icon = $derived(map[condIcon(cond)] ?? Cloud);
</script>

<Icon {size} class={cls} strokeWidth={1.8} />
