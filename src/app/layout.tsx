import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'Synthetic Users',
  description: 'Herramienta de usability testing sintético',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-gray-50">
        <nav className="bg-white border-b border-gray-200">
          <div className="max-w-4xl mx-auto px-6 h-12 flex items-center gap-6">
            <Link
              href="/"
              className="font-semibold text-gray-900 text-sm tracking-tight"
            >
              Synthetic Users
            </Link>
            <Link
              href="/personas"
              className="text-sm text-gray-500 hover:text-gray-900 transition-colors"
            >
              Personas
            </Link>
            <Link
              href="/sesiones"
              className="text-sm text-gray-500 hover:text-gray-900 transition-colors"
            >
              Sesiones
            </Link>
          </div>
        </nav>
        <main className="max-w-4xl mx-auto px-6 py-8">{children}</main>
      </body>
    </html>
  );
}
