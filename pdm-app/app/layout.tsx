import type { Metadata, Viewport } from "next";
import "./globals.css";
import BottomNav from "@/components/BottomNav";
import RegisterSW from "@/components/RegisterSW";
import ReminderWatcher from "@/components/ReminderWatcher";
import SleepWatcher from "@/components/SleepWatcher";
import BusWatcher from "@/components/BusWatcher";
import { asset } from "@/lib/basePath";

export const metadata: Metadata = {
  title: "PDM Tracker",
  description: "Nutrition, prise de masse, budget courses, sport et planning.",
  applicationName: "PDM Tracker",
  appleWebApp: { capable: true, title: "PDM", statusBarStyle: "black-translucent" },
  manifest: asset("/manifest.webmanifest"),
  icons: {
    icon: [{ url: asset("/icons/icon-192.png"), sizes: "192x192", type: "image/png" }],
    apple: [{ url: asset("/icons/apple-touch-icon.png"), sizes: "180x180" }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#0a0b0d",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-dvh font-sans antialiased">
        <main className="pt-safe mx-auto max-w-xl px-4 pb-28">{children}</main>
        <BottomNav />
        <RegisterSW />
        <ReminderWatcher />
        <SleepWatcher />
        <BusWatcher />
      </body>
    </html>
  );
}
