import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Resolve Ops Logistics",
  description: "Import recovery agent for Dubai importers. Championship demonstration with labelled simulated data.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
