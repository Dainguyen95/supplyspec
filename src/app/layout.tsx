import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "vietnamese"] });

export const metadata: Metadata = {
  title: "SupplySpec.com | Electronic Component Intelligence & BOM Risk Platform",
  description:
    "Nền tảng quản lý dữ liệu linh kiện điện tử, vòng đời sản phẩm, rủi ro chuỗi cung ứng và phân tích BOM chuyên nghiệp.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className={inter.className}>{children}</body>
    </html>
  );
}
