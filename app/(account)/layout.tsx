export const metadata = { robots: { index: false, follow: false } }

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen animate-page-enter">{children}</div>
}
