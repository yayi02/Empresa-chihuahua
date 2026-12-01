'use client';

import { FormEvent, useEffect, useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useCustomer } from '@/lib/storage';
import type { Customer } from '@/lib/types';

const statusLabel: Record<Customer['identityStatus'], { text: string; cls: string }> = {
  NONE: { text: 'Sin documento', cls: 'bg-gray-100 text-gray-600' },
  PENDING: { text: 'En revisión', cls: 'bg-yellow-100 text-yellow-700' },
  VERIFIED: { text: 'Verificada', cls: 'bg-green-100 text-green-700' },
  REJECTED: { text: 'Rechazada', cls: 'bg-red-100 text-red-700' },
};

export default function ProfilePage() {
  const { customer, save, ready } = useCustomer();
  const [form, setForm] = useState({ name: '', email: '' });
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (customer) setForm({ name: customer.name, email: customer.email });
  }, [customer]);

  useEffect(() => {
    if (!customer) return;
    api<Customer>(`/customers/${customer.id}`)
      .then((fresh) => {
        if (fresh.identityStatus !== customer.identityStatus) save(fresh);
      })
      .catch(() => undefined);
  }, [customer?.id]);

  async function onSave(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      save(await api<Customer>('/customers', { method: 'POST', body: JSON.stringify(form) }));
      setMessage({ ok: true, text: 'Datos guardados.' });
    } catch (err) {
      setMessage({ ok: false, text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  async function onUpload(e: FormEvent) {
    e.preventDefault();
    if (!customer || !file) return;
    setBusy(true);
    setMessage(null);
    try {
      const body = new FormData();
      body.append('file', file);
      save(await api<Customer>(`/customers/${customer.id}/identity`, { method: 'POST', body }));
      setFile(null);
      setMessage({ ok: true, text: 'Documento enviado. Un administrador lo revisará.' });
    } catch (err) {
      setMessage({ ok: false, text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return null;

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1 className="text-2xl font-extrabold">Mi perfil</h1>

      <form onSubmit={onSave} className="card space-y-4">
        <h2 className="font-bold">Datos personales</h2>
        <div>
          <label className="label" htmlFor="name">Nombre</label>
          <input
            id="name"
            required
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
            required
            className="input"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </div>
        <button className="btn" disabled={busy}>
          {customer ? 'Actualizar' : 'Registrarme'}
        </button>
      </form>

      {customer && (
        <form onSubmit={onUpload} className="card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">Verificación de identidad</h2>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${statusLabel[customer.identityStatus].cls}`}
            >
              {statusLabel[customer.identityStatus].text}
            </span>
          </div>
          <p className="text-sm text-gray-500">
            Sube una foto o PDF de tu identificación oficial (JPG, PNG o PDF, máx. 5 MB).
          </p>
          {customer.identityOriginalName && (
            <p className="text-xs text-gray-400">Último archivo: {customer.identityOriginalName}</p>
          )}
          <input
            type="file"
            accept="image/jpeg,image/png,application/pdf"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-4 file:py-2 file:font-semibold file:text-brand-700"
          />
          <button className="btn" disabled={busy || !file}>
            Subir documento
          </button>
        </form>
      )}

      {message && (
        <p
          className={`rounded-xl p-3 text-sm ${
            message.ok ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
          }`}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
