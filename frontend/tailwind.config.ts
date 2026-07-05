import type { Config } from "tailwindcss";

// Design direction: a security operations console, not a generic "hacker" theme.
// Base is a cold slate/graphite (not pure black) so severity colors read clearly
// against it. Amber is the signature accent - the color of a terminal alert,
// used sparingly against a desaturated backdrop.
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        console: {
          bg: "#0B0E14",
          panel: "#111621",
          panelAlt: "#161C2A",
          border: "#232B3D",
          muted: "#5B6478",
          text: "#DCE1EC",
        },
        severity: {
          critical: "#F0475E",
          high: "#F0824A",
          medium: "#F0B94A",
          low: "#4AA3F0",
          info: "#5B6478",
        },
        signal: {
          amber: "#F0B94A",
          cyan: "#3FD6C7",
        },
      },
      fontFamily: {
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
        sans: ["Inter", "ui-sans-serif", "system-ui"],
      },
      boxShadow: {
        panel: "0 0 0 1px #232B3D, 0 8px 24px -12px rgba(0,0,0,0.6)",
      },
    },
  },
  plugins: [],
};

export default config;
