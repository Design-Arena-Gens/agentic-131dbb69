import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "YouTube SEO Optimizer",
  description: "Analyze YouTube channels and optimize your video SEO",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
