import type { ReactNode } from 'react';
import { Logo } from './Logo';

interface AuthLayoutProps {
  title: string;
  description: string;
  children: ReactNode;
}

/** Shared frame of the login, registration and password pages. */
export const AuthLayout = ({ title, description, children }: AuthLayoutProps) => (
  <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
    <aside className="hidden flex-col bg-aubergine-900 text-white lg:flex">
      <div className="toran" aria-hidden />
      <div className="flex flex-1 flex-col justify-between p-12">
        <Logo />
        <div>
          <p className="max-w-md font-display text-5xl leading-[1.12]">Every ceremony, vendor and guest in one plan.</p>
          <p className="mt-5 max-w-sm text-lg text-white/80">
            Book vendors, track the budget, collect RSVPs and run the day from a single timeline.
          </p>
        </div>
        <p className="text-white/70">Weddings, conferences, birthdays and family functions</p>
      </div>
    </aside>
    <main className="flex items-center justify-center px-5 py-10">
      <div className="w-full max-w-md">
        <Logo className="mb-8 lg:hidden" />
        <h1 className="font-display text-4xl">{title}</h1>
        <p className="mt-1 mb-7 text-muted">{description}</p>
        {children}
      </div>
    </main>
  </div>
);

/** Frame of the pages that guests open from a link, without logging in. */
export const InviteLayout = ({ children }: { children: ReactNode }) => (
  <div className="min-h-dvh pb-16">
    <div className="toran bg-aubergine-900" aria-hidden />
    <main className="mx-auto max-w-2xl px-4 pt-10">{children}</main>
  </div>
);
