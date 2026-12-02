import type { Metadata } from "next";
import "./globals.css";
import AppChrome from "@/components/AppChrome";
import { ThemeProvider } from "@/components/ThemeProvider";

export const metadata: Metadata = {
  title: "SS POS",
  description: "Simple wholesale and retail point of sale system",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html data-theme="dark" lang="en">
      <body className="min-h-screen bg-background p-3 text-foreground antialiased">
        <ThemeProvider>
          <AppChrome />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}