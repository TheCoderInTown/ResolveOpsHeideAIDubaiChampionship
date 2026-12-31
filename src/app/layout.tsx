import type { Metadata, Viewport } from "next";
import "@fontsource-variable/source-sans-3";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Resolve Ops Logistics", template: "%s | Resolve Ops Logistics" },
  description: "Import recovery for Dubai importers. When a shipping route breaks, get a recovery you can approve. Demonstration with simulated data.",
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
