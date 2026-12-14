import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: {
          DEFAULT: "#090D16",
          elevated: "#111827",
          subtle: "#1A2333",
          border: "#243047"
        },
        consistency: {
          DEFAULT: "#10B981",
          bright: "#34D399",
          muted: "rgba(16, 185, 129, 0.14)"
        },
        xp: {
          DEFAULT: "#F97316",
          bright: "#FB923C",
          muted: "rgba(249, 115, 22, 0.14)"
        },
        improve: {
          DEFAULT: "#8B5CF6",
          bright: "#A78BFA",
          muted: "rgba(139, 92, 246, 0.14)"
        }
      },
      borderRadius: {
        card: "1.125rem"
      }
    }
  },
  plugins: []
};

export default config;
