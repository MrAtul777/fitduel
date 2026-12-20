import type { Config } from "tailwindcss";
import { fitduelTailwindThemeExtend } from "@fitduel/ui/theme";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}", "../../packages/ui/src/**/*.{ts,tsx}"],
  theme: {
    extend: fitduelTailwindThemeExtend
  },
  plugins: []
};

export default config;
