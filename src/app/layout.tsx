import JsonLd from "@/components/seo/JsonLd";
import { personSchema, websiteSchema } from "@/lib/schema";
import { Metadata } from "next";
import { Titillium_Web, Nanum_Pen_Script, Rampart_One } from "next/font/google";
import Navbar from "@/components/ui/navbar";
import Footer from "@/components/ui/footer";
import "highlight.js/styles/monokai-sublime.css";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { cn } from "@/lib/utils";

const titillium = Titillium_Web({
  subsets: ['latin'],
  variable: '--font-sans',
  weight: ["300","400","700"],
})

const nanumpenscript = Nanum_Pen_Script({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-voke",
});

const rampart = Rampart_One ({
  subsets: ["latin"],
  variable: "--font-rampart",
  weight: "400",
})

export const metadata: Metadata = {
  metadataBase: new URL('https://shamvoke.com'),
  title: {
    default: "sham voke blog",
    template: "%s | sham voke blog",
  },
  description: "Practical guides and honest reviews of the software, Android, Windows and Linux tools that make everyday tech life better — by Sham Voke.",
  keywords: [
    "Sham Voke",
    "shamvoke",
    "software reviews",
    "tech blog",
    "Android tips",
    "Windows tips",
    "Linux tools",
    "privacy tools",
    "free software",
    "tech how-to",
  ],
  authors: [{ name: "Sham Voke", url: "https://shamvoke.com" }],
  alternates: {
    types: {
      "application/rss+xml": "https://shamvoke.com/feed.xml",
    },
  },
  creator: "Sham Voke",
  publisher: "Sham Voke",
  openGraph: {
    title: "shamvoke blog",
    description: "Personal blog of Sham Voke — practical guides and honest reviews of software, Android, Windows and Linux tools.",
    url: "https://shamvoke.com",
    siteName: "Sham voke blog",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sham voke blog',
    description: 'Personal blog of Sham Voke, sharing thoughts on web development, design, creativity, branding, and digital ideas.',
    creator: '@shamvoke',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("antialiased", "font-sans", titillium.variable, nanumpenscript.variable, rampart.variable)}
    >
      <body>

        <JsonLd
          data={[
            personSchema,
            websiteSchema,
          ]}
        />
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem
            disableTransitionOnChange
          >
          <Navbar />
          {children}
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  )
}
