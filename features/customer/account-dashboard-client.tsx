'use client';

import Link from 'next/link';
import React, { useEffect, useState } from 'react';
import type { Customer, CustomerPlace, Order } from '@/lib/types';
import { formatMoney } from '@/lib/format';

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
      window.location.href = '/login';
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
              <div className="profile-grid">
                <ProfileField label="Name" value={customer?.name} />
                <ProfileField label="Email" value={customer?.email} />
                <ProfileField label="Phone" value={customer?.phone} />
                <ProfileField label="Customer ID" value={customer?.id} />
              </div>
              <p className="muted">Profile editing, password reset, and saved payment methods will be enabled once the Storefront API exposes those customer management endpoints.</p>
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

function ProfileField({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <span className="muted">{label}</span>
      <strong>{value ?? 'Not provided'}</strong>
    </div>
  );
}

function formatPlace(place: CustomerPlace) {
  return [place.street1, place.city, place.province, place.postal_code, place.country].filter(Boolean).join(', ') || place.address || 'Address details unavailable';
}
