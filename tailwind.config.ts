import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#050507",
          900: "#09090c",
          850: "#0d0d12",
          800: "#111117",
          750: "#15151d",
          700: "#1b1b24",
          600: "#252532",
          500: "#3a3a48"
        },
        violetEdge: "#8b5cf6",
        success: "#28d17c",
        danger: "#ff4d67",
        warning: "#f8c14a"
      },
      boxShadow: {
        krea: "0 18px 50px rgba(0,0,0,0.45)",
        glow: "0 0 0 1px rgba(139,92,246,0.45), 0 0 38px rgba(139,92,246,0.26)"
      },
      keyframes: {
        pulseGlow: {
          "0%, 100%": { boxShadow: "0 0 0 1px rgba(139,92,246,0.25), 0 0 16px rgba(139,92,246,0.22)" },
          "50%": { boxShadow: "0 0 0 1px rgba(139,92,246,0.75), 0 0 42px rgba(139,92,246,0.5)" }
        },
        edgeFlow: {
          from: { strokeDashoffset: "20" },
          to: { strokeDashoffset: "0" }
        }
      },
      animation: {
        pulseGlow: "pulseGlow 1.35s ease-in-out infinite",
        edgeFlow: "edgeFlow 0.8s linear infinite"
      }
    }
  },
  plugins: []
};

export default config;
