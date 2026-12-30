import type { Metadata, Viewport } from "next";
import "@/styles/globals.css";
export const metadata: Metadata = {
  title: "Nuestro 2027 · Tú y yo",
  description: "Un espacio privado para coleccionar momentos juntos.",
  robots: { index: false, follow: false },
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Nuestro 2027" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f9f2ed" };
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="es" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:"try{var t=localStorage.getItem('nuestro2027-theme');document.documentElement.dataset.theme=(t==='light'||t==='dark')?t:(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}catch(e){}"}}/></head><body>{children}</body></html>;
}
