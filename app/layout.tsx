import type { Metadata } from "next";
import { Archivo, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

// Voor de titels; wdth maakt brede letters mogelijk
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] });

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
    template: "%s | XKMedia",
    default: "XKMedia | Fotografie",
  },
  // Alleen voor pagina's zonder eigen omschrijving, zoals een privéalbum
  description: "Fotografie door XKMedia.",
  // Titel en omschrijving neemt Next per pagina over, ook voor Twitter. Een pagina die zelf
  // openGraph instelt, vervangt dit hele blok.
  openGraph: {
    type: "website",
    siteName: "XKMedia",
    locale: "nl_BE",
    images: [{ url: "/preview", type: "image/jpeg" }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="nl"
      className={`${geistSans.variable} ${geistMono.variable} ${archivo.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
