'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api, errorMessage, openAdminFile } from '@/lib/api';
import type { BusRoute, Customer } from '@/lib/types';

const TOKEN_KEY = 'chh_admin_token';

export default function AdminPage() {
  const [token, setToken] = useState('');
  const [routes, setRoutes] = useState<BusRoute[]>([]);
  const [pending, setPending] = useState<Customer[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [routeForm, setRouteForm] = useState({ origin: '', destination: '' });
  const [tripForm, setTripForm] = useState({
    routeId: '',
    departureAt: '',
    price: '',
    totalSeats: '40',
  });

  const headers = useCallback(() => ({ 'x-admin-token': token }), [token]);

  useEffect(() => {
    try {
      setToken(sessionStorage.getItem(TOKEN_KEY) ?? '');
    } catch {
    }
  }, []);

  const refresh = useCallback(async () => {
    try {
      const r = await api<BusRoute[]>('/routes');
      setRoutes(r);
      setTripForm((f) => ({ ...f, routeId: f.routeId || r[0]?.id || '' }));
      if (token) setPending(await api<Customer[]>('/customers', { headers: headers() }));
    } catch (e) {
      setMsg({ ok: false, text: errorMessage(e) });
    }
  }, [token, headers]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  function saveToken(value: string) {
    setToken(value);
    try {
      sessionStorage.setItem(TOKEN_KEY, value);
    } catch {
    }
  }

  async function run(action: () => Promise<unknown>, okText: string) {
    setMsg(null);
    try {
      await action();
      setMsg({ ok: true, text: okText });
      await refresh();
    } catch (e) {
      setMsg({ ok: false, text: errorMessage(e) });
    }
  }

  const addRoute = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {
      await api('/routes', {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify(routeForm),
      });
      setRouteForm({ origin: '', destination: '' });
    }, 'Ruta creada.');
  };

  const addTrip = (e: FormEvent) => {
    e.preventDefault();
    run(
      () =>
        api('/trips', {
          method: 'POST',
          headers: headers(),
          body: JSON.stringify({
            routeId: tripForm.routeId,
            departureAt: new Date(tripForm.departureAt).toISOString(),
            price: Number(tripForm.price),
            totalSeats: Number(tripForm.totalSeats),
          }),
        }),
      'Viaje creado con sus asientos.',
    );
  };

  const review = (id: string, status: 'VERIFIED' | 'REJECTED') =>
    run(
      () =>
        api(`/customers/${id}/identity`, {
          method: 'PATCH',
          headers: headers(),
          body: JSON.stringify({ status }),
        }),
      status === 'VERIFIED' ? 'Identidad verificada.' : 'Identidad rechazada.',
    );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Administración</h1>

      <div className="card">
        <label className="label" htmlFor="token">Token de administrador</label>
        <input
          id="token"
          type="password"
          className="input max-w-sm"
          value={token}
          onChange={(e) => saveToken(e.target.value)}
          placeholder="x-admin-token"
        />
      </div>

      {msg && (
        <p
          className={`rounded-xl p-3 text-sm ${
            msg.ok ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
          }`}
        >
          {msg.text}
        </p>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <form onSubmit={addRoute} className="card space-y-3">
          <h2 className="font-bold">Agregar ruta</h2>
          <div>
            <label className="label" htmlFor="origin">Origen</label>
            <input
              id="origin"
              required
              className="input"
              value={routeForm.origin}
              onChange={(e) => setRouteForm({ ...routeForm, origin: e.target.value })}
            />
          </div>
          <div>
            <label className="label" htmlFor="destination">Destino</label>
            <input
              id="destination"
              required
              className="input"
              value={routeForm.destination}
              onChange={(e) => setRouteForm({ ...routeForm, destination: e.target.value })}
            />
          </div>
          <button className="btn">Crear ruta</button>
        </form>

        <form onSubmit={addTrip} className="card space-y-3">
          <h2 className="font-bold">Programar viaje</h2>
          <div>
            <label className="label" htmlFor="route">Ruta</label>
            <select
              id="route"
              required
              className="input"
              value={tripForm.routeId}
              onChange={(e) => setTripForm({ ...tripForm, routeId: e.target.value })}
            >
              {routes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.origin} → {r.destination}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="departure">Salida</label>
            <input
              id="departure"
              type="datetime-local"
              required
              className="input"
              value={tripForm.departureAt}
              onChange={(e) => setTripForm({ ...tripForm, departureAt: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="price">Precio (MXN)</label>
              <input
                id="price"
                type="number"
                min={1}
                step="0.01"
                required
                className="input"
                value={tripForm.price}
                onChange={(e) => setTripForm({ ...tripForm, price: e.target.value })}
              />
            </div>
            <div>
              <label className="label" htmlFor="seats">Asientos</label>
              <input
                id="seats"
                type="number"
                min={1}
                max={60}
                required
                className="input"
                value={tripForm.totalSeats}
                onChange={(e) => setTripForm({ ...tripForm, totalSeats: e.target.value })}
              />
            </div>
          </div>
          <button className="btn">Crear viaje</button>
        </form>
      </div>

      <section className="card space-y-3">
        <h2 className="font-bold">Verificación de identidad</h2>
        {!token && <p className="text-sm text-gray-500">Ingresa el token para ver los documentos.</p>}
        {token && pending.length === 0 && (
          <p className="text-sm text-gray-500">No hay documentos enviados.</p>
        )}
        <ul className="divide-y">
          {pending.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-semibold">{c.name}</p>
                <p className="text-xs text-gray-500">
                  {c.email} · {c.identityStatus}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  className="btn-ghost"
                  onClick={() =>
                    openAdminFile(`/customers/${c.id}/identity-file`, token).catch((e) =>
                      setMsg({ ok: false, text: errorMessage(e) }),
                    )
                  }
                >
                  Ver archivo
                </button>
                <button className="btn" onClick={() => review(c.id, 'VERIFIED')}>
                  Verificar
                </button>
                <button className="btn-ghost" onClick={() => review(c.id, 'REJECTED')}>
                  Rechazar
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
