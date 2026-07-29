import type { Metadata } from "next";
import { Geist, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import Toast from "@/components/Toast";
import { SITE_URL } from "@/lib/site";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const DESCRIPTION =
  "Type any GitHub username and watch AI turn your commits into a developer narrative.";

export const metadata: Metadata = {
  // Required for file-based OG images to resolve to absolute URLs.
  metadataBase: new URL(SITE_URL),
  title: {
    default: "GitStory — Your GitHub, Your Story",
    template: "%s · GitStory",
  },
  description: DESCRIPTION,
  openGraph: {
    siteName: "GitStory",
    type: "website",
    title: "GitStory — Your GitHub, Your Story",
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: "GitStory — Your GitHub, Your Story",
    description: DESCRIPTION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geist.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable}`}
    >
      <body className="flex min-h-screen flex-col bg-bg-primary text-text-primary antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange={false}
        >
          {children}
          <Toast />
        </ThemeProvider>
      </body>
    </html>
  );
}
