import "./globals.css";
import StoreProvider from "@/providers/StoreProvider";
import { ThemeProvider } from "@/providers/ThemeProvider";

export const metadata = {
  title: "AI Newsroom & Growth OS",
  description: "Executive digital newsroom production & growth platform",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Gotu&family=Inter:wght@300;400;500;600;700&family=Manrope:wght@400;600;700;800&family=Noto+Sans+Devanagari:wght@400;600;700;800;900&family=Poppins:wght@400;600;700;800;900&family=Rozha+One&family=Tiro+Devanagari+Hindi:ital@0;1&display=swap"
          rel="stylesheet"
        />
        <link rel="stylesheet" href="/output.css" />
      </head>
      <body className="min-h-full flex flex-col bg-[#171719] text-[#F7F4EF] transition-colors duration-200">
        <StoreProvider>
          <ThemeProvider>{children}</ThemeProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
