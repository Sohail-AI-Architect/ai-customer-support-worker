import type { Metadata } from "next";
import "./globals.css";

const siteUrl = "https://ai-fde-lab.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "AI Customer Support Worker — Human-in-the-Loop Demo",
  description:
    "AI customer support worker demo with bounded automation, approvals, escalations, and a live chat/agent queue workflow.",
  openGraph: {
    title: "AI Customer Support Worker — Human-in-the-Loop Demo",
    description: "Bounded AI support automation with human approvals, escalations, and agent queue workflow.",
    url: siteUrl,
    siteName: "AI Support Worker",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "AI customer support worker demo" }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "AI Customer Support Worker — Human-in-the-Loop Demo",
    description: "Bounded AI support automation with human approvals and escalations.",
    images: ["/og.png"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('theme'); if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';} document.documentElement.dataset.theme=t;}catch(e){}`,
          }}
        />
        {children}
      </body>
    </html>
  );
}
