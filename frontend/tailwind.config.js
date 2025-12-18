/** @type {import('tailwindcss').Config} */
export default {
    darkMode: 'class',
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                youtube: {
                    red: '#FF0000',
                    black: '#282828',
                    dark: '#0F0F0F',
                    gray: '#606060',
                    light: '#F1F1F1'
                }
            }
        },
    },
    plugins: [],
}
