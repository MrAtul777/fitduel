import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AdminAuthProvider } from "@/context/AdminAuthContext";

export const metadata: Metadata = {
  title: "FitDuel Admin Portal — Governance, Anti-Cheat & Scoring Operations",
  description: "Isolated RBAC staff administration console for FitDuel."
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#090D16"
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-canvas text-slate-100 antialiased">
        <AdminAuthProvider>{children}</AdminAuthProvider>
      </body>
    </html>
  );
}
