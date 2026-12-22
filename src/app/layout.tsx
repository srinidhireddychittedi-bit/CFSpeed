import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import Navbar from "@/components/Navbar";
import MobileNav from "@/components/MobileNav";
import MainWrapper from "@/components/MainWrapper";
import PageTransition from "@/components/PageTransition";
import ToastProvider from "@/components/ToastProvider";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import NextTopLoader from "nextjs-toploader";
import { getServerSession, Session } from "next-auth";
import { authOptions } from "@/lib/auth";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "CFSpeed",
    template: "%s | CFSpeed",
  },
  description:
    "Speed training for competitive programmers. Train with adaptive timers calibrated to real Codeforces contest data.",
  keywords: ["codeforces", "competitive programming", "speed training", "cp", "icpc"],
  authors: [{ name: "Srinidhi Reddy", url: "https://github.com/srinidhireddychittedi-bit" }],
  creator: "Srinidhi Reddy",
  icons: {
    icon: "/logo.svg",
    shortcut: "/logo.svg",
    apple: "/logo.svg",
  },
  openGraph: {
    title: "CFSpeed — Competitive Programming Speed Trainer",
    description:
      "Train with adaptive timers calibrated to real Codeforces contest data. 11,000+ problems. 8 difficulty levels.",
    type: "website",
    url: "https://cfspeed.vercel.app",
  },
};

export const viewport: Viewport = {
  themeColor: "#09090b",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/** Fetch the server session with a timeout to avoid blocking the layout. */
async function getSessionSafe(timeoutMs = 2000): Promise<Session | null> {
  try {
    const session = await Promise.race([
      getServerSession(authOptions),
      new Promise<null>((_, reject) =>
        setTimeout(() => reject(new Error("Session timeout")), timeoutMs)
      ),
    ]);
    return session as Session | null;
  } catch (error: any) {
    // Let Next.js handle DYNAMIC_SERVER_USAGE (e.g., when using cookies())
    if (error?.digest === "DYNAMIC_SERVER_USAGE") throw error;
    if (process.env.NODE_ENV === "development") {
      console.error("[layout] Session fetch failed:", error);
    }
    return null;
  }
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getSessionSafe();

  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <NextTopLoader
          color="#f43f5e"
          initialPosition={0.08}
          crawlSpeed={100}
          height={2}
          crawl
          showSpinner={false}
          easing="ease"
          speed={150}
          shadow="0 0 10px #f43f5e,0 0 5px #f43f5e"
        />
        <Providers session={session}>
          <Navbar />
          <ErrorBoundary>
            <PageTransition>
              <MainWrapper>{children}</MainWrapper>
            </PageTransition>
          </ErrorBoundary>
          <MobileNav />
          <ToastProvider />
        </Providers>
      </body>
    </html>
  );
}
