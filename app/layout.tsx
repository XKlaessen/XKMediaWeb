import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://xkmedia.be"),
  title: {
    template: "%s | XK Media",
    default: "XK Media | Fotografie",
  },
  description: "Portfolio van XK Media: landschap, urban en portretfotografie.",
  // Titel en omschrijving neemt Next per pagina over, ook voor Twitter. Een pagina die zelf
  // openGraph instelt, vervangt dit hele blok.
  openGraph: {
    type: "website",
    siteName: "XK Media",
    locale: "nl_BE",
    images: [{ url: "/preview", type: "image/jpeg" }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="nl"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
