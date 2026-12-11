import {
  Geist,
  Geist_Mono,
  Noto_Sans_Devanagari,
  Noto_Sans_Kannada,
  Noto_Sans_Telugu,
} from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LocationGate from "@/components/LocationGate";
import SupabaseMissingBanner from "@/components/SupabaseMissingBanner";
import { AuthProvider } from "@/context/AuthContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { LocationProvider } from "@/context/LocationContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const notoKannada = Noto_Sans_Kannada({
  variable: "--font-noto-kannada",
  subsets: ["kannada"],
  weight: ["400", "500", "600", "700"],
});

const notoDevanagari = Noto_Sans_Devanagari({
  variable: "--font-noto-devanagari",
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
});

const notoTelugu = Noto_Sans_Telugu({
  variable: "--font-noto-telugu",
  subsets: ["telugu"],
  weight: ["400", "500", "600", "700"],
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
      className={`${geistSans.variable} ${geistMono.variable} ${notoKannada.variable} ${notoDevanagari.variable} ${notoTelugu.variable} h-full antialiased`}
    >
      <body
        className={`${notoKannada.variable} ${notoDevanagari.variable} ${notoTelugu.variable} flex min-h-full flex-col bg-background font-sans text-foreground`}
      >
        <LanguageProvider>
          <AuthProvider>
            <LocationProvider>
              <Navbar />
              <LocationGate />
              <SupabaseMissingBanner />

              <main className="flex-1">{children}</main>

              <Footer />
            </LocationProvider>
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
