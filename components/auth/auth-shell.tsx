import Link from 'next/link';
import React from 'react';

export function AuthShell({
  title,
  description,
  children,
  footer
}: {
  title: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <section className="container auth-page">
      <div className="auth-panel stack">
        <div>
          <h1>{title}</h1>
          <p className="muted">{description}</p>
        </div>
        {children}
        {footer && <div className="auth-footer">{footer}</div>}
      </div>
      <Link className="button ghost" href="/">Continue shopping</Link>
    </section>
  );
}
