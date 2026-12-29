import { Link, useRouterState } from "@tanstack/react-router";
import { ChartNoAxesCombined, LayoutDashboard } from "lucide-react";
import type { ReactNode } from "react";
import { PublicShell } from "@/components/dgmm/PublicShell";
import type { ArmateurAccount } from "@/lib/dgmm/auth";
import { cn } from "@/lib/utils";

export function ArmateurShell({
  armateur,
  onLogout,
  children,
}: {
  armateur: ArmateurAccount;
  onLogout: () => void;
  children: ReactNode;
}) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const navigation = [
    { to: "/armateur", label: "Tableau de bord", icon: LayoutDashboard },
    {
      to: "/armateur/statistiques",
      label: "Données et statistiques",
      icon: ChartNoAxesCombined,
    },
  ] as const;

  return (
    <PublicShell
      titre="Espace Armateurs"
      utilisateur={
        <>
          <div className="font-semibold">{armateur.entreprise}</div>
          <div className="text-primary-foreground/70">{armateur.contact}</div>
        </>
      }
      onLogout={onLogout}
    >
      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <nav
            aria-label="Navigation de l’espace armateur"
            className="rounded-xl border bg-card p-2 shadow-card"
          >
            <div className="px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Espace armateur
            </div>
            {navigation.map(({ to, label, icon: Icon }) => {
              const active =
                to === "/armateur"
                  ? pathname === to || pathname === `${to}/`
                  : pathname.startsWith(to);
              return (
                <Link
                  key={to}
                  to={to}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground/75 hover:bg-muted hover:text-foreground",
                  )}
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  {label}
                </Link>
              );
            })}
          </nav>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </PublicShell>
  );
}
