import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "Admin Console",
    template: "%s | IEEE Kerala Hub Admin",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
