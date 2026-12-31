import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import { GlobalAiWidget } from "@/components/ai/global-ai-widget";
import { AosProvider } from "@/components/motion/aos-provider";
import { BookmarksProvider } from "@/components/public/bookmarks-provider";
import { PwaProvider } from "@/components/public/pwa-provider";
import { LiquidGlassTabBar } from "@/components/public/liquid-glass-tab-bar";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  applicationName: "IEEE Kerala Hub",
  title: {
    default: "IEEE Opportunity & Information Hub — Kerala",
    template: "%s | IEEE Kerala Hub",
  },
  description:
    "Centralized, AI-assisted and human-verified platform for Kerala engineering students: IEEE & IEEE PES updates, emerging technologies, scholarships, and tech events.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "IEEE Hub",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { url: "/icons/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  keywords: [
    "IEEE Kerala Section",
    "IEEE PES Kerala Chapter",
    "Kerala engineering scholarships",
    "Kerala hackathons",
    "Tech events Kerala",
    "Emerging technologies",
  ],
  openGraph: {
    title: "IEEE Opportunity & Information Hub — Kerala",
    description:
      "Verified IEEE & PES updates, scholarships, emerging tech news, and fests for students across Kerala.",
    type: "website",
    locale: "en_IN",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#00629B" },
    { media: "(prefers-color-scheme: dark)", color: "#07101d" },
  ],
};

// Minimal FOUC prevention script for color-scheme override (Modern Web Guidance pattern)
const colorSchemeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem('color-scheme');
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute('content', stored === 'light' || stored === 'dark' ? stored : 'light dark');
    var isDark = stored ? stored === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.classList.toggle('dark', isDark);
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${plusJakarta.variable}`} suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: colorSchemeInitScript }} />
      </head>
      <body className="min-h-screen bg-background text-foreground antialiased selection:bg-primary/20 selection:text-foreground">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-lg"
        >
          Skip to main content
        </a>
        <PwaProvider>
          <BookmarksProvider>
            {children}
            <AosProvider />
            <LiquidGlassTabBar />
            <GlobalAiWidget />
          </BookmarksProvider>
        </PwaProvider>
        <Toaster richColors position="bottom-right" closeButton />
      </body>
    </html>
  );
}
