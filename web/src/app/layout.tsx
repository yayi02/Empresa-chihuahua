import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'Chihuahueños | Boletos de autobús',
  description: 'Compra boletos para viajes entre estados.',
};

const links = [
  { href: '/', label: 'Rutas' },
  { href: '/tickets', label: 'Mis boletos' },
  { href: '/profile', label: 'Mi perfil' },
  { href: '/admin', label: 'Admin' },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen font-sans">
        <header className="sticky top-0 z-10 border-b border-orange-100 bg-white/90 backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
            <Link href="/" className="flex items-center gap-2 text-lg font-extrabold">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-500 text-white">
                🚌
              </span>
              Chihuahueños
            </Link>
            <nav className="flex gap-4 text-sm font-medium text-gray-600">
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="hover:text-brand-600">
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
        <footer className="py-8 text-center text-xs text-gray-400">
          Chihuahueños S.A. de C.V. · Proyecto final Desarrollo Web Avanzado
        </footer>
      </body>
    </html>
  );
}
