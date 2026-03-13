export default function InternalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Internal routes use the existing theme system (user's chosen theme)
  // No override needed — ThemeProvider in root layout handles it
  return <>{children}</>;
}
