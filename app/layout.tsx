import type { Metadata } from "next";
import "./globals.css";
import AppChrome from "@/components/AppChrome";
import { ThemeProvider } from "@/components/ThemeProvider";
import QueryProvider from "@/components/providers/QueryProvider";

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
      <body className="min-h-screen bg-background px-3 pb-24 pt-3 text-foreground antialiased sm:px-5 sm:pb-24 sm:pt-4 lg:px-8 lg:pt-5">
        <QueryProvider>
          <ThemeProvider>
            <AppChrome />
            {children}
          </ThemeProvider>
        </QueryProvider>
      </body>
    </html>
  );
}