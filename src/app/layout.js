import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LocationGate from "@/components/LocationGate";
import { AuthProvider } from "@/context/AuthContext";
import { LocationProvider } from "@/context/LocationContext";
import { isSupabaseConfigured } from "@/lib/supabaseClient";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "HerMarket",
  description:
    "A marketplace for women entrepreneurs — home bakers, tailors, craft and jewellery makers.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <AuthProvider>
          <LocationProvider>
            <Navbar />
            <LocationGate />

            {/* Friendly notice if Supabase keys are missing from .env.local */}
            {!isSupabaseConfigured && (
              <div className="border-b border-coral-200 bg-coral-50 px-4 py-2.5 text-center text-sm text-plum-900">
                Supabase is not configured yet. Add{" "}
                <code className="rounded bg-coral-100 px-1.5 py-0.5 font-mono text-xs">
                  NEXT_PUBLIC_SUPABASE_URL
                </code>{" "}
                and{" "}
                <code className="rounded bg-coral-100 px-1.5 py-0.5 font-mono text-xs">
                  NEXT_PUBLIC_SUPABASE_ANON_KEY
                </code>{" "}
                to <code className="font-mono text-xs">.env.local</code> to
                connect your backend.
              </div>
            )}

            <main className="flex-1">{children}</main>

            <Footer />
          </LocationProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
