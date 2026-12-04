import type { ReactNode } from 'react';
import { Logo } from './Logo';
import './AuthLayout.css';

interface AuthLayoutProps {
  variant: 'dark' | 'brand';
  aside: ReactNode;
  children: ReactNode;
}

export function AuthLayout({ variant, aside, children }: AuthLayoutProps) {
  return (
    <div className="auth">
      <section className={`auth__aside auth__aside--${variant}`}>
        <Logo inverse={variant === 'brand'} />
        <div className="auth__aside-body">{aside}</div>
        <p className="auth__aside-foot">Données INFORM, OMS et GBIF · Nuit de l'Info 2026</p>
      </section>
      <main className="auth__main">{children}</main>
    </div>
  );
}
