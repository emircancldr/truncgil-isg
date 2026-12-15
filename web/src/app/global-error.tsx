"use client";

import { useEffect } from "react";

import "./globals.css";

/**
 * Shown only when the root layout itself breaks. It replaces the whole document, so it brings
 * its own <html> and styles, and it cannot use the translations or the theme the layout sets
 * up: its few words are written here, and it stays in the light theme.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="tr">
      <body className="grid min-h-dvh place-items-center bg-background px-4 font-sans text-foreground antialiased">
        <title>Bir şeyler ters gitti · Trunçgil İSG</title>
        <main className="flex max-w-md flex-col items-start gap-4">
          <h1 className="text-2xl font-semibold">Bir şeyler ters gitti</h1>
          <p className="text-muted-foreground">
            Uygulama açılırken beklenmedik bir hata oluştu. Tekrar deneyebilir ya da sayfayı
            yenileyebilirsiniz.
          </p>
          <button
            type="button"
            onClick={retry}
            className="h-10 cursor-pointer rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:brightness-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            Tekrar dene
          </button>
        </main>
      </body>
    </html>
  );
}
