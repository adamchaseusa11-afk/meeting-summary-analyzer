import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Аналитика встреч | Meeting Summary Analyzer",
  description: "AI-powered meeting transcript analysis powered by Claude",
  viewport: "width=device-width, initial-scale=1",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}