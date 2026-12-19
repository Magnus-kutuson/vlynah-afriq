import type { Metadata } from "next";
import { Bai_Jamjuree, Cinzel, Great_Vibes } from "next/font/google";
import { BrandDefs } from "@/components/brand";
import { SplashScreen } from "@/components/spinner";
import "./globals.css";

const baiJamjuree = Bai_Jamjuree({
  variable: "--font-bai-jamjuree",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

// The logo's lettering: engraved capitals for "VLYNAH AFRIQ", script for the tagline.
const cinzel = Cinzel({ variable: "--font-cinzel", subsets: ["latin"], weight: ["500", "600"] });
const greatVibes = Great_Vibes({ variable: "--font-great-vibes", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: "Vlynah Afriq Wears",
  description: "Bold African prints and tailored pieces.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${baiJamjuree.variable} ${cinzel.variable} ${greatVibes.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <BrandDefs />
        <SplashScreen />
        {children}
      </body>
    </html>
  );
}
