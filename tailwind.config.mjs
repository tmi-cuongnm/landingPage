/** @type {import('tailwindcss').Config} */
export default {
	content: ['./src/**/*.{astro,html,js,jsx,ts,tsx,md,mdx}'],
	theme: {
		extend: {
			colors: {
				primary: '#00113a',
				secondary: '#0059bb',
				background: '#f8f9fa',
				surface: '#f8f9fa',
				'primary-container': '#002366',
				'secondary-container': '#0070ea',
				'surface-container': '#edeeef',
				'surface-container-low': '#f3f4f5',
				'surface-container-lowest': '#ffffff',
				'surface-container-high': '#e7e8e9',
				'surface-container-highest': '#e1e3e4',
				'surface-variant': '#e1e3e4',
				outline: '#757682',
				'outline-variant': '#c5c6d2',
				'on-surface': '#191c1d',
				'on-surface-variant': '#444650',
				'primary-fixed': '#dbe1ff',
				'primary-fixed-dim': '#b3c5ff',
				'secondary-fixed': '#d8e2ff',
				'secondary-fixed-dim': '#adc7ff',
			},
			fontFamily: {
				headline: ['Manrope', 'sans-serif'],
				body: ['Inter', 'sans-serif'],
				label: ['Inter', 'sans-serif'],
			},
		},
	},
};
