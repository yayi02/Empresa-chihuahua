'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { formatDateTime, formatMoney } from '@/lib/format';
import { getHolderId, useCustomer } from '@/lib/storage';
import type { Customer, SeatMap, SeatView } from '@/lib/types';

const POLL_MS = 4000;

const seatStyles: Record<SeatView['state'], string> = {
  AVAILABLE: 'border-gray-300 bg-white hover:border-brand-500 hover:bg-brand-50',
  MINE: 'border-brand-600 bg-brand-500 text-white shadow-md',
  TAKEN: 'cursor-not-allowed border-yellow-300 bg-yellow-100 text-yellow-700',
  SOLD: 'cursor-not-allowed border-gray-300 bg-gray-300 text-gray-500',
};

export default function TripPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { customer, save: saveCustomer } = useCustomer();

  const [holderId, setHolderId] = useState('');
  const [data, setData] = useState<SeatMap | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [form, setForm] = useState({ name: '', email: '' });

  useEffect(() => setHolderId(getHolderId()), []);

  const load = useCallback(async () => {
    if (!holderId) return;
    try {
      setData(await api<SeatMap>(`/trips/${id}/seats?holderId=${holderId}`));
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [id, holderId]);

  useEffect(() => {
    load();
    const t = setInterval(load, POLL_MS);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const mine = useMemo(() => data?.seats.filter((s) => s.state === 'MINE') ?? [], [data]);

  const secondsLeft = useMemo(() => {
    const times = mine.map((s) => new Date(s.expiresAt ?? 0).getTime());
    if (!times.length) return 0;
    return Math.max(0, Math.floor((Math.min(...times) - now) / 1000));
  }, [mine, now]);

  useEffect(() => {
    if (mine.length > 0 && secondsLeft === 0) load();
  }, [mine.length, secondsLeft, load]);

  async function toggle(seat: SeatView) {
    if (busy || seat.state === 'SOLD' || seat.state === 'TAKEN') return;
    setBusy(true);
    setError(null);
    try {
      await api(`/trips/${id}/${seat.state === 'MINE' ? 'release' : 'hold'}`, {
        method: 'POST',
        body: JSON.stringify({ holderId, seatNumbers: [seat.number] }),
      });
    } catch (e) {
      setError(errorMessage(e));
    }
    await load();
    setBusy(false);
  }

  async function buy() {
    if (!data) return;
    setBusy(true);
    setError(null);
    try {
      let buyer = customer;
      if (!buyer) {
        buyer = await api<Customer>('/customers', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        saveCustomer(buyer);
      }
      await api(`/trips/${id}/purchase`, {
        method: 'POST',
        body: JSON.stringify({
          holderId,
          customerId: buyer.id,
          seatNumbers: mine.map((s) => s.number),
        }),
      });
      router.push('/tickets?ok=1');
    } catch (e) {
      setError(errorMessage(e));
      await load();
    } finally {
      setBusy(false);
    }
  }

  if (!data) {
    return error ? (
      <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>
    ) : (
      <p className="text-gray-500">Cargando asientos…</p>
    );
  }

  const { trip, seats } = data;
  const rows: SeatView[][] = [];
  for (let i = 0; i < seats.length; i += 4) rows.push(seats.slice(i, i + 4));

  const total = mine.length * trip.price;
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const needsCustomer = !customer;
  const canBuy =
    mine.length > 0 &&
    secondsLeft > 0 &&
    !busy &&
    (!needsCustomer || (form.name.trim().length > 0 && /\S+@\S+\.\S+/.test(form.email)));

  const SeatButton = ({ seat }: { seat: SeatView }) => (
    <button
      type="button"
      onClick={() => toggle(seat)}
      disabled={busy || seat.state === 'SOLD' || seat.state === 'TAKEN'}
      aria-label={`Asiento ${seat.number}`}
      className={`h-11 w-11 rounded-lg border-2 text-sm font-bold transition ${seatStyles[seat.state]}`}
    >
      {seat.number}
    </button>
  );

  return (
    <div className="space-y-6">
      <Link
        href={`/routes/${trip.route.id}`}
        className="text-sm font-medium text-brand-600 hover:underline"
      >
        ← Salidas
      </Link>

      <div>
        <h1 className="text-2xl font-extrabold">
          {trip.route.origin} <span className="text-brand-500">→</span> {trip.route.destination}
        </h1>
        <p className="capitalize text-gray-500">{formatDateTime(trip.departureAt)}</p>
      </div>

      <div className="grid gap-6 md:grid-cols-[1fr_320px]">
        <section className="card">
          <div className="mb-4 flex flex-wrap gap-4 text-xs text-gray-600">
            <Legend color="bg-white border-gray-300" label="Disponible" />
            <Legend color="bg-brand-500 border-brand-600" label="Tu selección" />
            <Legend color="bg-yellow-100 border-yellow-300" label="En proceso de compra" />
            <Legend color="bg-gray-300 border-gray-300" label="Vendido" />
          </div>

          <div className="mx-auto w-fit rounded-3xl border-2 border-gray-200 bg-gray-50 p-5">
            <div className="mb-4 text-right text-xs font-semibold text-gray-400">🚍 Conductor</div>
            <div className="space-y-2">
              {rows.map((row, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="flex gap-2">
                    {row.slice(0, 2).map((s) => (
                      <SeatButton key={s.number} seat={s} />
                    ))}
                  </div>
                  <div className="w-8" />
                  <div className="flex gap-2">
                    {row.slice(2).map((s) => (
                      <SeatButton key={s.number} seat={s} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <aside className="card h-fit space-y-4 md:sticky md:top-20">
          <h2 className="text-lg font-bold">Tu compra</h2>

          {mine.length === 0 ? (
            <p className="text-sm text-gray-500">
              Selecciona uno o más asientos. Quedarán reservados para ti durante 5 minutos.
            </p>
          ) : (
            <>
              <ul className="space-y-1 text-sm">
                {mine.map((s) => (
                  <li key={s.number} className="flex justify-between">
                    <span>Asiento {s.number}</span>
                    <span>{formatMoney(trip.price)}</span>
                  </li>
                ))}
              </ul>
              <div className="flex justify-between border-t pt-3 text-lg font-extrabold">
                <span>Total</span>
                <span>{formatMoney(total)}</span>
              </div>
              <p
                className={`rounded-lg px-3 py-2 text-center text-sm font-semibold ${
                  secondsLeft < 60 ? 'bg-red-50 text-red-700' : 'bg-brand-50 text-brand-700'
                }`}
              >
                Reservado por {mm}:{ss}
              </p>

              {needsCustomer && (
                <div className="space-y-3">
                  <div>
                    <label className="label" htmlFor="name">Nombre</label>
                    <input
                      id="name"
                      className="input"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="email">Correo</label>
                    <input
                      id="email"
                      type="email"
                      className="input"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                  </div>
                </div>
              )}

              {!needsCustomer && (
                <p className="text-xs text-gray-500">
                  Comprando como <b>{customer?.name}</b> ({customer?.email})
                </p>
              )}

              <button className="btn w-full" disabled={!canBuy} onClick={buy}>
                {busy ? 'Procesando…' : `Comprar ${mine.length} boleto${mine.length > 1 ? 's' : ''}`}
              </button>
              <p className="text-center text-[11px] text-gray-400">
                Pago simulado: no se realiza ningún cargo real.
              </p>
            </>
          )}

          {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        </aside>
      </div>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`inline-block h-4 w-4 rounded border-2 ${color}`} />
      {label}
    </span>
  );
}
