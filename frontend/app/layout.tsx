import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sentinel — Discord Server Security Scanner",
  description: "Find permission misconfigurations, risky bots, and raid gaps before someone else does.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-console-bg text-console-text min-h-screen scanline">{children}</body>
    </html>
  );
}
