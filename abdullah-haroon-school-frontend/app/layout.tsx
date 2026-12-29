import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Navbar } from "../components/common/Navbar";
import { Footer } from "../components/common/Footer";
import { PwaRegister } from "../components/common/PwaRegister";
import { AuthProvider } from "../components/common/AuthProvider";

export const metadata: Metadata = {
  title: "Lady Nusrat Haroon School - Management & Billing Portal",
  description: "Official School Student Data, Fee Structures, and Monthly Billing Portal",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/icons/ios/32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/android/launchericon-192x192.png", sizes: "192x192", type: "image/png" },
    ],
    shortcut: "/icons/ios/32.png",
    apple: [{ url: "/icons/ios/180.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "LNH School",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#327b76",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans bg-slate-50 text-slate-900 selection:bg-emerald-500 selection:text-white">
        <PwaRegister />
        <AuthProvider>
          <Navbar />
          <div className="flex-1 w-full">{children}</div>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
