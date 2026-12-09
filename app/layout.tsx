import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DroneCamPro | Seus momentos em foco",
  description: "Encontre as fotos dos seus melhores momentos com a DroneCamPro.",
  icons: {
    icon: "/favicon.svg?v=2",
    shortcut: "/favicon.svg?v=2",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="antialiased">{children}</body>
    </html>
  );
}
