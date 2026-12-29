import { createFileRoute, Navigate } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, Ship, Users } from "lucide-react";
import { ArmateurShell } from "@/components/dgmm/ArmateurShell";
import { CarteSkeleton } from "@/components/dgmm/Skeletons";
import { ConformityGauge } from "@/components/dgmm/ConformityGauge";
import { CircularGauge } from "@/components/dgmm/Anim";
import { PageHeader, Panel, StatCard } from "@/components/dgmm/Page";
import { SectionStatistiques, TableauArmateur } from "@/components/dgmm/Statistiques";
import { armateurSession, useArmateur } from "@/lib/dgmm/auth";
import { aptitudeAu } from "@/components/dgmm/RoleCard";
import { armateur as getArmateur } from "@/lib/dgmm/maritime";
import { niveauConformite, useMarins, useVisites } from "@/lib/dgmm/store";

export const Route = createFileRoute("/armateur/statistiques")({
  ssr: false,
  pendingComponent: CarteSkeleton,
  head: () => ({
    meta: [
      { title: "Données et statistiques — Espace Armateurs — DGMM" },
      {
        name: "description",
        content: "Indicateurs de conformité des équipages et statistiques de la flotte.",
      },
    ],
  }),
  component: StatistiquesArmateur,
});

function StatistiquesArmateur() {
  const armateur = useArmateur();
  const marins = useMarins();
  const visites = useVisites();

  if (!armateur) return <Navigate to="/armateur" />;

  const effectif = marins.filter((marin) => marin.entreprise === armateur.entreprise);
  const flotte = getArmateur(armateur.entreprise)?.navires ?? armateur.navires ?? [];
  const today = new Date().toISOString().slice(0, 10);
  const conformes = effectif.filter((marin) => {
    const status = aptitudeAu(marin, visites, today).st;
    return status === "valide" || status === "expire_bientot";
  }).length;

  return (
    <ArmateurShell armateur={armateur} onLogout={() => armateurSession.write(null)}>
      <PageHeader
        eyebrow="Espace armateur"
        title="Données et statistiques"
        subtitle="Indicateurs de conformité et données de performance de votre flotte."
      />
      <SectionStatistiques
        titre="Performance de la flotte"
        description="Conformité de l’effectif, alertes d’expiration et indicateurs prédictifs de votre compagnie."
      >
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Marins rattachés" value={effectif.length} icon={Users} />
          <StatCard
            label="Aptes aujourd'hui"
            value={conformes}
            icon={CheckCircle2}
            tone="success"
          />
          <StatCard
            label="Non conformes"
            value={effectif.length - conformes}
            icon={AlertTriangle}
            tone="danger"
            hint="certificat expiré ou absent"
          />
          <StatCard label="Navires" value={flotte.length} icon={Ship} />
        </div>

        <Panel
          title="Santé réglementaire de l'effectif"
          description="Certificats médicaux STCW à ce jour"
        >
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <CircularGauge
              value={effectif.length ? (conformes / effectif.length) * 100 : 0}
              label="Aptitude globale de l'effectif"
              size={108}
            />
            <div className="w-full flex-1">
              <ConformityGauge
                niveaux={effectif.map((marin) => niveauConformite(marin, visites))}
              />
            </div>
          </div>
        </Panel>

        <TableauArmateur entreprise={armateur.entreprise} />
      </SectionStatistiques>
    </ArmateurShell>
  );
}
