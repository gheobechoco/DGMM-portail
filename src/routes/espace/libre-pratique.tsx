import { BarreFiltres, FiltreSelect, Pagination, usePagination } from "@/components/dgmm/Listes";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Anchor, CheckCircle2, Clock, Radio, ShieldAlert, Stethoscope, XCircle } from "lucide-react";
import { RequirePerm } from "@/components/dgmm/Guard";
import { EmptyState, PageHeader, Panel, StatCard } from "@/components/dgmm/Page";
import { ListeControlesLP, PastilleLP, ResumeLP } from "@/components/dgmm/LibrePratiqueVue";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { can } from "@/lib/dgmm/rules";
import type { Account } from "@/lib/dgmm/auth";
import { useInspections } from "@/lib/dgmm/navires";
import {
  accorderLP,
  controlesLP,
  exigerVisiteLP,
  libelleEta,
  radioPossible,
  refuserLP,
  useLibrePratique,
  type DemandeLP,
  type StatutLP,
} from "@/lib/dgmm/librePratique";

export const Route = createFileRoute("/espace/libre-pratique")({
  head: () => ({ meta: [{ title: "Libre pratique des navires — GDM | DGMM" }] }),
  component: () => <RequirePerm perm="libre_pratique">{(s) => <LibrePratique session={s} />}</RequirePerm>,
});

type Filtre = "a_instruire" | "visite_requise" | "accordee" | "refusee" | "tous";

function LibrePratique({ session }: { session: Account }) {
  const demandes = useLibrePratique();
  const inspections = useInspections();
  const [filtre, setFiltre] = useState<Filtre>("a_instruire");
  const [choisi, setChoisi] = useState<number | null>(null);
  const n = (s: StatutLP) => demandes.filter((d) => d.statut === s).length;
  const visibles = demandes
    .filter((d) => filtre === "tous" || (filtre === "a_instruire" ? d.statut === "deposee" : d.statut === filtre))
    .sort((a, b) => (filtre === "tous" || filtre === "accordee" || filtre === "refusee" ? b.eta.localeCompare(a.eta) : a.eta.localeCompare(b.eta)));
  const pg = usePagination(visibles, 8);
  const sel = demandes.find((d) => d.id === choisi);

  return (
    <>
      <PageHeader eyebrow="Service de santé des gens de mer" title="Libre pratique des navires" aides={["librePratique", "dms", "sanitaireNavire"]} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="À instruire" value={n("deposee")} icon={Clock} tone="gold" hint="arrivée la plus proche en tête" />
        <StatCard label="Visites à bord exigées" value={n("visite_requise")} icon={Stethoscope} tone="warning" hint="aucun débarquement avant la visite" />
        <StatCard label="Accordées" value={n("accordee")} icon={CheckCircle2} tone="success" />
        <StatCard label="Refusées" value={n("refusee")} icon={ShieldAlert} tone="danger" />
      </div>
      <BarreFiltres>
        <FiltreSelect
          id="filtre-lp"
          label="Afficher"
          value={filtre}
          onChange={(f) => { setFiltre(f); setChoisi(null); }}
          options={[
            { value: "a_instruire", label: "À instruire", n: n("deposee") },
            { value: "visite_requise", label: "Visite à bord exigée", n: n("visite_requise") },
            { value: "accordee", label: "Accordées", n: n("accordee") },
            { value: "refusee", label: "Refusées", n: n("refusee") },
            { value: "tous", label: "Toutes les demandes", n: demandes.length },
          ]}
        />
      </BarreFiltres>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <Panel bodyClassName="p-0">
          {visibles.length === 0 ? (
            <EmptyState icon={Anchor} title="Aucune demande">Aucune demande de libre pratique dans cette catégorie.</EmptyState>
          ) : (
            <ul className="divide-y">
              {pg.visibles.map((d) => (
                <li key={d.id}>
                  <button type="button" onClick={() => setChoisi(d.id)} aria-current={choisi === d.id} className={cn("selection-carte w-full px-5 py-3 text-left hover:bg-muted/50", choisi === d.id && "bg-primary/5")}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-primary">{d.navire}</span>
                      <span className="font-mono text-xs text-muted-foreground">{d.numero}</span>
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground">{d.armateur} · {d.port} · arrivée le {libelleEta(d.eta)}</div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <PastilleLP statut={d.statut} />
                      {d.statut === "deposee" && !radioPossible(controlesLP(d, inspections)) && <span className="text-[11px] font-semibold text-warning">Point à vérifier</span>}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <Pagination {...pg} />
        </Panel>

        <div>
          {!sel ? (
            <Panel><p className="text-sm text-muted-foreground">Choisissez une demande pour voir la déclaration maritime de santé, les contrôles et la décision.</p></Panel>
          ) : (
            <FicheLP key={sel.id} d={sel} session={session} />
          )}
        </div>
      </div>
    </>
  );
}

function FicheLP({ d, session }: { d: DemandeLP; session: Account }) {
  const inspections = useInspections();
  const ctrl = controlesLP(d, inspections);
  const radio = radioPossible(ctrl);
  const decide = can(session.role, "libre_pratique.decider");
  const [action, setAction] = useState<"visite" | "refus" | "accord" | null>(null);
  const [texte, setTexte] = useState("");
  const ouvrir = (a: typeof action) => { setAction(a); setTexte(""); };

  return (
    <div className="space-y-5">
      <Panel
        title={<span className="flex flex-wrap items-center gap-2">{d.navire} <PastilleLP statut={d.statut} /></span>}
        description={`${d.numero} · ${d.armateur}${d.imo ? ` · OMI ${d.imo}` : ""} · déposée le ${new Date(d.deposeeLe).toLocaleDateString("fr-FR")}`}
      >
        <ResumeLP d={d} />
      </Panel>

      <Panel title="Contrôles du service de santé" description={radio ? "Rien à signaler : la libre pratique peut être accordée par radio, sans visite." : "Un point au moins n'est pas satisfait : une visite sanitaire à bord est nécessaire avant d'accorder."}>
        <ListeControlesLP controles={ctrl} />
      </Panel>

      {decide && (d.statut === "deposee" || d.statut === "visite_requise") && (
        <Panel title="Décision du médecin" description={d.statut === "deposee" ? "Accorder par radio, ou exiger une visite à bord avant tout débarquement." : "Après la visite à bord : accorder, avec d'éventuelles mesures, ou refuser."}>
          {action ? (
            <div className="flex flex-wrap items-end gap-2">
              <label className="min-w-60 flex-1 text-xs font-medium">
                {action === "visite" ? "Motif de la visite" : action === "refus" ? "Motif du refus et mesures sanitaires" : "Mesures imposées (facultatif)"}
                <input
                  id="texte-decision-lp"
                  className="field-dgmm mt-1 h-9 w-full rounded-md bg-card px-3 text-sm"
                  value={texte}
                  onChange={(e) => setTexte(e.target.value)}
                  placeholder={action === "visite" ? "Ex. malade déclaré : examen à bord" : action === "refus" ? "Ex. cas suspect confirmé : isolement et quarantaine" : "Ex. dératisation de la cambuse sous 48 h"}
                />
              </label>
              <Button size="sm" variant="ghost" onClick={() => setAction(null)}>Annuler</Button>
              {action === "visite" && <Button size="sm" variant="secondary" disabled={!texte.trim()} onClick={() => { exigerVisiteLP(d.id, session.nom, texte); toast.success("Visite à bord exigée", { description: "L'armateur est prévenu : aucun débarquement avant la visite." }); setAction(null); }}>Confirmer</Button>}
              {action === "refus" && <Button size="sm" variant="destructive" disabled={!texte.trim()} onClick={() => { refuserLP(d.id, session.nom, texte); toast.success("Libre pratique refusée"); setAction(null); }}>Confirmer le refus</Button>}
              {action === "accord" && <Button size="sm" variant="secondary" onClick={() => { accorderLP(d.id, session.nom, "apres_visite", texte); toast.success("Libre pratique accordée", { description: "Décision scellée." }); setAction(null); }}>Accorder la libre pratique</Button>}
            </div>
          ) : d.statut === "deposee" ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => ouvrir("refus")}><XCircle /> Refuser</Button>
              <Button variant="outline" onClick={() => ouvrir("visite")}><Stethoscope /> Exiger une visite à bord</Button>
              <Button variant="secondary" disabled={!radio} title={radio ? undefined : "Un contrôle n'est pas satisfait : visite à bord nécessaire"} onClick={() => { accorderLP(d.id, session.nom, "radio"); toast.success("Libre pratique accordée par radio", { description: "Décision scellée." }); }}><Radio /> Accorder par radio</Button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => ouvrir("refus")}><XCircle /> Refuser après visite</Button>
              <Button variant="secondary" onClick={() => ouvrir("accord")}><CheckCircle2 /> Accorder après visite</Button>
            </div>
          )}
        </Panel>
      )}
    </div>
  );
}
