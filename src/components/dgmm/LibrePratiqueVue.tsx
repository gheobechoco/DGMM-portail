import { CheckCircle2, FileCheck2, ShieldCheck, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { STATUT_LP, libelleEta, sceauIntactLP, type ControleLP, type DemandeLP, type StatutLP } from "@/lib/dgmm/librePratique";

const fr = (d: string) => new Date(d).toLocaleString("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** Pastille du statut d'une demande de libre pratique. */
export function PastilleLP({ statut }: { statut: StatutLP }) {
  const e = STATUT_LP[statut];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold", e.ton)}>
      <span className={cn("size-2 rounded-full", e.point, statut === "deposee" && "animate-pulse")} />
      {e.libelle}
    </span>
  );
}

/** Contrôles du service de santé, coche verte ou croix rouge. */
export function ListeControlesLP({ controles }: { controles: ControleLP[] }) {
  return (
    <ul className="space-y-2">
      {controles.map((c) => (
        <li key={c.libelle} className="flex gap-2 text-sm">
          {c.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" /> : <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" />}
          <div className="min-w-0">
            <div className="font-medium">{c.libelle}</div>
            <div className="text-xs text-muted-foreground">{c.detail}</div>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Résumé d'une demande : escale, effectif, DMS et décision. Partagé par la DGMM et l'armateur. */
export function ResumeLP({ d }: { d: DemandeLP }) {
  const intact = sceauIntactLP(d);
  return (
    <div className="space-y-4 text-sm">
      <dl className="grid gap-x-5 gap-y-2 sm:grid-cols-2">
        <div><dt className="text-xs text-muted-foreground">Arrivée prévue</dt><dd className="font-medium">{libelleEta(d.eta)} · {d.port}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Provenance</dt><dd className="font-medium">{d.provenance}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Escales des 30 derniers jours</dt><dd className="font-medium">{d.escales30j || "—"}</dd></div>
        <div><dt className="text-xs text-muted-foreground">À bord</dt><dd className="font-medium">{d.equipage} membres d'équipage{d.passagers ? ` · ${d.passagers} passagers` : ""}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Commandant</dt><dd className="font-medium">{d.commandant}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Pavillon</dt><dd className="font-medium">{d.pavillon || "—"}</dd></div>
      </dl>
      {d.dmsScan && <p className="inline-flex items-center gap-1 text-xs text-muted-foreground"><FileCheck2 className="size-3" /> Déclaration maritime de santé : {d.dmsScan}</p>}
      {d.dms.observations && <p className="rounded-md bg-muted/60 px-3 py-2 text-xs">Observations du commandant : {d.dms.observations}</p>}
      {d.visiteExigee && (
        <p className="rounded-md bg-warning/10 px-3 py-2 text-xs text-warning">
          Visite à bord exigée le {fr(d.visiteExigee.le)} par {d.visiteExigee.par}{d.visiteExigee.texte ? ` : ${d.visiteExigee.texte}` : ""}. Aucun débarquement ni opération avant la visite.
        </p>
      )}
      {d.decision && d.statut === "accordee" && (
        <div className="rounded-md border border-success/30 bg-success/8 px-3 py-2 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-success"><ShieldCheck className="size-4" /> Libre pratique n° {d.numero} accordée {d.decision.mode === "radio" ? "par radio, sans visite" : "après visite sanitaire à bord"}</div>
          <div className="mt-1 text-muted-foreground">Le {fr(d.decision.le)} par {d.decision.par}. Débarquement de l'équipage et opérations commerciales autorisés.</div>
          {d.decision.texte && <div className="mt-1">Mesures : {d.decision.texte}</div>}
          {intact === false && <div className="mt-1 font-semibold text-destructive">Le contenu ne correspond plus au sceau du service de santé.</div>}
        </div>
      )}
      {d.decision && d.statut === "refusee" && (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">Refusée le {fr(d.decision.le)} par {d.decision.par} : {d.decision.texte}</p>
      )}
    </div>
  );
}
