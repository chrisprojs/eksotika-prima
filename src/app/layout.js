import Script from "next/script";
import Footer from "@/components/footer/page";
import "./globals.css";
import Navbar from "@/components/navbar/page";
import { CurrencyProvider } from "@/components/currencyProvider/CurrencyProvider";
import CurrencyNotice from "@/components/currencyNotice/CurrencyNotice";
import { headers } from "next/headers";
import { defaultLocale, getHtmlLanguage } from "@/lib/i18n";

export const metadata = {
  authors: [{ name: "Eksotika Prima" }],
  creator: "Eksotika Prima",
  publisher: "Eksotika Prima",
  icons: {
    icon: "/favicon.ico",
    apple: "/asset/logo.jpg",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
};

export default async function RootLayout({ children }) {
  const locale = (await headers()).get("x-site-locale") || defaultLocale;

  return (
    <html lang={getHtmlLanguage(locale)} suppressHydrationWarning>
      <body>
        <div className="app-container">
          <CurrencyProvider>
            <Navbar />
            <div className="page-layout">{children}</div>
            <Footer />
            <CurrencyNotice />
          </CurrencyProvider>
        </div>
        <Script
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7470776396597629"
          crossOrigin="anonymous"
          strategy="beforeInteractive"
        />
      </body>
    </html>
  );
}
