import type { Metadata } from "next";
import { Gloock, STIX_Two_Text } from "next/font/google";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { site, SITE_URL } from "@/lib/content";
import "katex/dist/katex.min.css";
import "./globals.css";

// Gloock is a sharp Didone for large sizes, from the family of types in which Lagrange and Laplace were printed. STIX was drawn for scientific papers, so the text looks like one.
const heading = Gloock({ subsets: ["latin", "latin-ext"], variable: "--font-gloock", display: "swap", weight: "400" });
const text = STIX_Two_Text({ subsets: ["latin", "latin-ext"], variable: "--font-stix", display: "swap", style: ["normal", "italic"] });

const description =
  "The METU chapter of SIAM brings together students interested in applied mathematics, scientific computing, data science, and related areas. Seminars, workshops, and reading groups at the Institute of Applied Mathematics.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: site.name, template: `%s · ${site.short_name}` },
  description,
  icons: { icon: "/images/metu-siam-logo.svg" },
  alternates: { types: { "application/rss+xml": `${SITE_URL}/feed.xml` } },
  openGraph: { type: "website", siteName: site.name, title: site.name, description, images: ["/images/metu-siam-logo.png"] },
  twitter: { card: "summary", site: "@MetuSiam" },
};

const themeInit = `(function(){try{var t=localStorage.getItem('theme');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.setAttribute('data-theme',t)}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${heading.variable} ${text.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
