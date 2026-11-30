import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "أم البراندات Brands Mom | ملابس ليكي وللصغيرين",
  description:
    "ملابس مريحة وأنيقة للنساء والأطفال. اختاري قطع بتحبيها ليكي ولأصغر حد في حياتك.",
  applicationName: "Brands Mom",
  openGraph: {
    title: "أم البراندات Brands Mom | ملابس ليكي وللصغيرين",
    description: "قطع سهلة، مريحة، وبتضيف لمسة فرح ليومك.",
    locale: "ar_EG",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
