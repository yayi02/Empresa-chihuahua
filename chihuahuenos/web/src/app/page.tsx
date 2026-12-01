import Link from 'next/link';
import { api, errorMessage } from '@/lib/api';
import type { BusRoute } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let routes: BusRoute[] = [];
  let error: string | null = null;
  try {
    routes = await api<BusRoute[]>('/routes');
  } catch (e) {
    error = errorMessage(e);
  }

  return (
    <div className="space-y-8">
      <section className="rounded-3xl bg-gradient-to-br from-brand-500 to-brand-700 p-8 text-white shadow-lg">
        <h1 className="text-3xl font-extrabold sm:text-4xl">¿A dónde viajas hoy?</h1>
        <p className="mt-2 max-w-xl text-orange-50">
          Elige tu ruta, escoge tu asiento y listo. Los asientos que seleccionas se
          reservan para ti mientras terminas tu compra.
        </p>
      </section>

      {error && (
        <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
          No se pudieron cargar las rutas: {error}
        </p>
      )}

      <section className="grid gap-4 sm:grid-cols-2">
        {routes.map((r) => (
          <Link
            key={r.id}
            href={`/routes/${r.id}`}
            className="card group transition hover:-translate-y-0.5 hover:border-brand-500 hover:shadow-md"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Ruta</p>
            <div className="mt-2 flex items-center gap-3 text-lg font-bold">
              <span>{r.origin}</span>
              <span className="text-brand-500 transition group-hover:translate-x-1">→</span>
              <span>{r.destination}</span>
            </div>
            <p className="mt-3 text-sm font-semibold text-brand-600">Ver salidas</p>
          </Link>
        ))}
      </section>

      {!error && routes.length === 0 && (
        <p className="text-center text-gray-500">Aún no hay rutas disponibles.</p>
      )}
    </div>
  );
}
