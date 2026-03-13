import { ThemeProvider } from "@/components/theme-provider";

export default function InternalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ThemeProvider>{children}</ThemeProvider>;
}
