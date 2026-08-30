'use client';

import Link from 'next/link';
import React, { useEffect, useState } from 'react';
import type { Customer, CustomerPlace, Order } from '@/lib/types';
import { formatMoney } from '@/lib/format';
import { navigateBrowser } from '@/lib/navigation';

type Tab = 'overview' | 'orders' | 'addresses' | 'profile';

export function AccountDashboardClient({ initialCustomer }: { initialCustomer?: Customer | null }) {
  const [tab, setTab] = useState<Tab>('overview');
  const [customer, setCustomer] = useState<Customer | null>(initialCustomer ?? null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [places, setPlaces] = useState<CustomerPlace[]>([]);
  const [ordersStatus, setOrdersStatus] = useState('Loading orders...');
  const [placesStatus, setPlacesStatus] = useState('Loading saved addresses...');
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/storefront/auth/session')
      .then((response) => response.json())
      .then((payload) => setCustomer(payload.customer ?? initialCustomer ?? null));

    fetch('/api/storefront/orders')
      .then((response) => response.json())
      .then((payload) => {
        setOrders(payload.orders ?? []);
        setOrdersStatus(payload.error ?? '');
      });

    fetch('/api/storefront/customer/places')
      .then((response) => response.json())
      .then((payload) => {
        setPlaces(payload.places ?? []);
        setPlacesStatus(payload.error ?? '');
      });
  }, [initialCustomer]);

  async function logout() {
    const response = await fetch('/api/storefront/auth/logout', { method: 'POST' });
    if (response.ok) {
      navigateBrowser('/login');
      return;
    }
    setStatus('Unable to sign out.');
  }

  return (
    <section className="container account-page">
      <div className="account-heading">
        <div>
          <h1>Your account</h1>
          <p className="muted">Manage orders, saved addresses, and customer details.</p>
        </div>
        <button className="button secondary" onClick={logout}>Sign out</button>
      </div>

      <div className="account-layout">
        <nav className="account-tabs" aria-label="Account sections">
          {([
            ['overview', 'Overview'],
            ['orders', 'Orders'],
            ['addresses', 'Addresses'],
            ['profile', 'Profile']
          ] as [Tab, string][]).map(([value, label]) => (
            <button key={value} className={tab === value ? 'account-tab active' : 'account-tab'} onClick={() => setTab(value)}>
              {label}
            </button>
          ))}
        </nav>

        <div className="account-panel stack">
          {tab === 'overview' && (
            <>
              <h2>Welcome back{customer?.name ? `, ${customer.name}` : ''}</h2>
              <div className="account-summary-grid">
                <SummaryCard label="Orders" value={String(orders.length)} description={orders.length ? 'Recent order history is available.' : 'No orders yet.'} />
                <SummaryCard label="Addresses" value={String(places.length)} description={places.length ? 'Saved addresses are ready for checkout.' : 'Add addresses from Fleetbase-powered checkout flows.'} />
                <SummaryCard label="Profile" value={customer?.email ?? customer?.phone ?? 'Active'} description="Customer session is active." />
              </div>
            </>
          )}

          {tab === 'orders' && (
            <>
              <h2>Orders</h2>
              {ordersStatus && <p className="muted">{ordersStatus}</p>}
              {!ordersStatus && orders.length === 0 && <EmptyState title="No orders yet" description="Orders will appear here after checkout." />}
              <div className="stack">
                {orders.map((order) => (
                  <article key={order.id} className="account-list-item">
                    <div>
                      <strong>{order.public_id ?? order.id}</strong>
                      <p className="muted">{order.status ?? 'Pending'} {order.created_at ? `- ${new Date(order.created_at).toLocaleString()}` : ''}</p>
                      {order.total !== undefined && <p>{formatMoney(order.total, order.currency)}</p>}
                    </div>
                    <Link className="button secondary" href={`/orders/${order.id}`}>View</Link>
                  </article>
                ))}
              </div>
            </>
          )}

          {tab === 'addresses' && (
            <>
              <h2>Saved addresses</h2>
              {placesStatus && <p className="muted">{placesStatus}</p>}
              {!placesStatus && places.length === 0 && <EmptyState title="No saved addresses" description="Saved places from Fleetbase will appear here when available." />}
              <div className="stack">
                {places.map((place) => (
                  <article key={place.id} className="account-list-item">
                    <div>
                      <strong>{place.name ?? place.address ?? 'Saved address'}</strong>
                      <p className="muted">{formatPlace(place)}</p>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          {tab === 'profile' && (
            <>
              <h2>Profile</h2>
              {customer ? <ProfileForm customer={customer} onSaved={setCustomer} /> : <p className="muted">Customer details are unavailable.</p>}
              <p className="muted">Password reset and saved payment management are outside this release.</p>
              {status && <p style={{ color: 'var(--error)' }}>{status}</p>}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function SummaryCard({ label, value, description }: { label: string; value: string; description: string }) {
  return (
    <article className="summary-card">
      <span className="muted">{label}</span>
      <strong>{value}</strong>
      <p className="muted">{description}</p>
    </article>
  );
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="empty-state">
      <strong>{title}</strong>
      <p className="muted">{description}</p>
    </div>
  );
}

function ProfileForm({ customer, onSaved }: { customer: Customer; onSaved: (customer: Customer) => void }) {
  const [name, setName] = useState(customer.name ?? '');
  const [email, setEmail] = useState(customer.email ?? '');
  const [phone, setPhone] = useState(customer.phone ?? '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch('/api/storefront/customer/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? 'Unable to update your profile.');
      onSaved(payload.customer);
      setMessage('Profile updated.');
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'Unable to update your profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="stack" onSubmit={save}>
      <div className="profile-grid">
        <label className="stack" style={{ gap: 8 }}><strong>Name</strong><input className="field" required maxLength={191} value={name} onChange={(event) => setName(event.target.value)} /></label>
        <label className="stack" style={{ gap: 8 }}><strong>Email</strong><input className="field" required type="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} /></label>
        <label className="stack" style={{ gap: 8 }}><strong>Phone</strong><input className="field" maxLength={64} value={phone} onChange={(event) => setPhone(event.target.value)} /></label>
      </div>
      <button className="button" disabled={saving}>{saving ? 'Saving...' : 'Save profile'}</button>
      {message && <p role="status" className="muted">{message}</p>}
    </form>
  );
}

function formatPlace(place: CustomerPlace) {
  return [place.street1, place.city, place.province, place.postal_code, place.country].filter(Boolean).join(', ') || place.address || 'Address details unavailable';
}
