import type { Metadata, Viewport } from "next";
import "./globals.css";
import { PreviewStoreProvider } from "@/context/PreviewStoreContext";

export const metadata: Metadata = {
  title: "FitDuel — The Social Leaderboard Where Showing Up Beats Showing Off",
  description:
    "Track every workout, compete with friends, and build consistency across gym, running, walking, yoga, cycling, and sports."
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#090D16"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-canvas text-slate-100 antialiased">
        <PreviewStoreProvider>{children}</PreviewStoreProvider>
      </body>
    </html>
  );
}
