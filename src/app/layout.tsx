import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Toaster } from "sonner";
import "./globals.css";
import { ConvexClientProvider } from "@/components/providers/convex-provider";

export const metadata: Metadata = {
  title: "Pompi — the whiteboard that builds your website",
  description: "Drop in your ideas and the sites you love. Your AI team designs your website, builds it, puts it live and keeps it updated, right on the board. No code needed.",
  applicationName: "Pompi",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let initialToken: string | null = null;
  if (process.env.NEXT_PUBLIC_CONVEX_URL) {
    try {
      const { getToken } = await import("@/lib/auth-server");
      initialToken = (await getToken()) ?? null;
    } catch {
      initialToken = null;
    }
  }
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col font-sans" suppressHydrationWarning>
        <ConvexClientProvider initialToken={initialToken}>{children}</ConvexClientProvider>
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
