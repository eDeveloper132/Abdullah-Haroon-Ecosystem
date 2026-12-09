import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "../components/common/Navbar";
import { Footer } from "../components/common/Footer";

export const metadata: Metadata = {
  title: "Lady Nusrat Haroon School - Management & Billing Ecosystem",
  description: "Official School Student Data, Fee Structures, and Monthly Billing Ecosystem",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans bg-slate-50 text-slate-900 selection:bg-emerald-500 selection:text-white">
        <Navbar />
        <div className="flex-1 w-full">{children}</div>
        <Footer />
      </body>
    </html>
  );
}
