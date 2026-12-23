import type { ReactNode } from "react";
import type { Metadata } from "next";
import "./dashboard.css";
import "./vitracy.css";

export const metadata: Metadata = { title: "Vitracy", description: "Recupere oportunidades comerciais no momento certo." };

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
