'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { formatDateTime, formatMoney } from '@/lib/format';
import { useCustomer } from '@/lib/storage';
import type { Ticket } from '@/lib/types';

function TicketsContent() {
  const { customer, ready } = useCustomer();
  const params = useSearchParams();
  const [tickets, setTickets] = useState<Ticket[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!customer) return;
    api<Ticket[]>(`/customers/${customer.id}/tickets`)
      .then(setTickets)
      .catch((e) => setError(errorMessage(e)));
  }, [customer]);

  if (!ready) return null;

  if (!customer) {
    return (
      <div className="card space-y-3 text-center">
        <p className="text-gray-600">
          Aún no tienes boletos en este navegador. Compra uno o registra tus datos en tu perfil.
        </p>
        <div className="flex justify-center gap-3">
          <Link href="/" className="btn">Ver rutas</Link>
          <Link href="/profile" className="btn-ghost">Ir a mi perfil</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {params.get('ok') && (
        <p className="rounded-xl bg-green-50 p-4 text-sm font-medium text-green-700">
          ¡Compra exitosa! Estos son tus boletos.
        </p>
      )}
      {error && <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {tickets && tickets.length === 0 && (
        <p className="card text-gray-500">Todavía no has comprado boletos.</p>
      )}

      <ul className="grid gap-4 sm:grid-cols-2">
        {tickets?.map((t) => (
          <li key={t.id} className="card relative overflow-hidden">
            <div className="absolute inset-y-0 left-0 w-1.5 bg-brand-500" />
            <div className="pl-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                Código
              </p>
              <p className="font-mono text-lg font-extrabold">{t.code}</p>
              <p className="mt-3 font-bold">
                {t.trip.route.origin} → {t.trip.route.destination}
              </p>
              <p className="text-sm capitalize text-gray-500">{formatDateTime(t.trip.departureAt)}</p>
              <div className="mt-3 flex justify-between text-sm">
                <span>
                  Asiento <b>{t.seatNumber}</b>
                </span>
                <span className="font-semibold">{formatMoney(t.price)}</span>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function TicketsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Mis boletos</h1>
      <Suspense fallback={null}>
        <TicketsContent />
      </Suspense>
    </div>
  );
}
