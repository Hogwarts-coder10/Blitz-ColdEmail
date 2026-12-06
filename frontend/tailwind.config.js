/** @type {import('tailwindcss').Config} */
export default {
    darkMode: "class",
    content: ["./index.html", "./src/**/*.{js,jsx}"],
    theme: {
        extend: {
            fontFamily: {
                serif: ["var(--font-geist-serif)", "Georgia", "serif"],
                sans: ["Satoshi", "system-ui", "-apple-system", "sans-serif"],
                mono: ["var(--font-geist-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
            },
        },
    },
    plugins: [],
};
