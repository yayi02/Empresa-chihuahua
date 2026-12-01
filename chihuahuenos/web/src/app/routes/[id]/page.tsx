import Link from 'next/link';
import { api, errorMessage } from '@/lib/api';
import { formatMoney, formatShortDate, formatTime } from '@/lib/format';
import type { BusRoute, Trip } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function RoutePage({ params }: { params: { id: string } }) {
  let route: BusRoute | null = null;
  let trips: Trip[] = [];
  let error: string | null = null;

  try {
    [route, trips] = await Promise.all([
      api<BusRoute>(`/routes/${params.id}`),
      api<Trip[]>(`/trips?routeId=${params.id}`),
    ]);
  } catch (e) {
    error = errorMessage(e);
  }

  return (
    <div className="space-y-6">
      <Link href="/" className="text-sm font-medium text-brand-600 hover:underline">
        ← Todas las rutas
      </Link>

      {error || !route ? (
        <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>
      ) : (
        <>
          <h1 className="text-2xl font-extrabold">
            {route.origin} <span className="text-brand-500">→</span> {route.destination}
          </h1>

          {trips.length === 0 && (
            <p className="card text-gray-500">No hay salidas programadas para esta ruta.</p>
          )}

          <ul className="space-y-3">
            {trips.map((t) => {
              const soldOut = (t.availableSeats ?? 0) === 0;
              return (
                <li key={t.id} className="card flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold capitalize text-gray-500">
                      {formatShortDate(t.departureAt)}
                    </p>
                    <p className="text-2xl font-extrabold">{formatTime(t.departureAt)}</p>
                  </div>
                  <div className="text-sm text-gray-500">
                    {soldOut ? (
                      <span className="font-semibold text-red-600">Agotado</span>
                    ) : (
                      <span>
                        <b className="text-ink">{t.availableSeats}</b> de {t.totalSeats} asientos
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    <p className="text-lg font-bold">{formatMoney(t.price)}</p>
                    {soldOut ? (
                      <span className="btn-ghost cursor-not-allowed opacity-50">Sin lugares</span>
                    ) : (
                      <Link href={`/trips/${t.id}`} className="btn">
                        Elegir asientos
                      </Link>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
