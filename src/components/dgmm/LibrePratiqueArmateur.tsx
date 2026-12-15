import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Anchor, ChevronDown, Plus, Send } from "lucide-react";
import { EmptyState, Field, Panel, inputClass, selectClass, textareaClass } from "@/components/dgmm/Page";
import { Aide } from "@/components/dgmm/Aide";
import { PastilleLP, ResumeLP } from "@/components/dgmm/LibrePratiqueVue";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ArmateurAccount } from "@/lib/dgmm/auth";
import type { Navire } from "@/lib/dgmm/maritime";
import { idNavire } from "@/lib/dgmm/navires";
import {
  PORTS_ENTREE,
  QUESTIONS_DMS,
  deposerDemandeLP,
  libelleEta,
  manquesDemande,
  useLibrePratique,
  type ReponsesDMS,
} from "@/lib/dgmm/librePratique";

const DMS_VIDE: ReponsesDMS = { malades: false, deces: false, suspicion: false, vecteurs: false, embarquementsEnRoute: false, observations: "" };

/** Onglet « Libre pratique » de l'espace armateur : demandes avant l'arrivée et décisions du service de santé. */
export function LibrePratiqueArmateur({ a, flotte }: { a: ArmateurAccount; flotte: Navire[] }) {
  const demandes = useLibrePratique()
    .filter((d) => d.armateur === a.entreprise)
    .sort((p, q) => q.eta.localeCompare(p.eta));
  const [form, setForm] = useState(false);
  const [ouvert, setOuvert] = useState<number | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          Avant chaque arrivée d'un navire venant de l'étranger, demandez la libre pratique : aucun débarquement ni opération sans accord du service de santé. <Aide terme="librePratique" />
        </p>
        {!form && <Button variant="gold" size="sm" disabled={!flotte.length} onClick={() => setForm(true)}><Plus /> Demander la libre pratique</Button>}
      </div>

      {form && <FormulaireLP a={a} flotte={flotte} onFini={() => setForm(false)} />}

      {demandes.length === 0 ? (
        <Panel>
          <EmptyState icon={Anchor} title="Aucune demande de libre pratique">Déposez la demande avec la déclaration maritime de santé signée par le commandant, avant l'arrivée au port.</EmptyState>
        </Panel>
      ) : (
        <Panel bodyClassName="p-0">
          <ul className="divide-y">
            {demandes.map((d) => (
              <li key={d.id}>
                <button type="button" onClick={() => setOuvert(ouvert === d.id ? null : d.id)} aria-expanded={ouvert === d.id} className="flex w-full items-start justify-between gap-3 px-5 py-3 text-left hover:bg-muted/50">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-primary">{d.navire}</span>
                      <span className="font-mono text-xs text-muted-foreground">{d.numero}</span>
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground">{d.port} · arrivée le {libelleEta(d.eta)} · depuis {d.provenance}</div>
                    <div className="mt-1.5"><PastilleLP statut={d.statut} /></div>
                  </div>
                  <ChevronDown className={cn("mt-1 size-4 shrink-0 text-muted-foreground transition-transform", ouvert === d.id && "rotate-180")} />
                </button>
                {ouvert === d.id && <div className="px-5 pb-4"><ResumeLP d={d} /></div>}
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}

function FormulaireLP({ a, flotte, onFini }: { a: ArmateurAccount; flotte: Navire[]; onFini: () => void }) {
  const [navire, setNavire] = useState(flotte[0]?.nom ?? "");
  const [port, setPort] = useState<string>(PORTS_ENTREE[0]);
  const [eta, setEta] = useState("");
  const [provenance, setProvenance] = useState("");
  const [escales30j, setEscales] = useState("");
  const [equipage, setEquipage] = useState("");
  const [passagers, setPassagers] = useState("0");
  const [commandant, setCommandant] = useState("");
  const [dms, setDms] = useState<ReponsesDMS>(DMS_VIDE);
  const [dmsScan, setDmsScan] = useState<string | undefined>(undefined);
  const n = flotte.find((x) => x.nom === navire);
  const brouillon = {
    navireId: n ? idNavire(n.imo, n.nom) : "", navire, imo: n?.imo ?? "", armateur: a.entreprise, pavillon: n?.pavillon ?? "",
    port, eta, provenance, escales30j, equipage: Number(equipage) || 0, passagers: Number(passagers) || 0, commandant, dms, dmsScan,
  };
  const manques = manquesDemande(brouillon);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const r = deposerDemandeLP(brouillon);
    if (typeof r === "string") { toast.error(r); return; }
    toast.success(`Demande ${r.numero} déposée`, { description: "Le service de santé des gens de mer l'instruit avant l'arrivée." });
    onFini();
  };

  return (
    <Panel title="Demande de libre pratique" description="À déposer avant l'arrivée : la déclaration maritime de santé est signée par le commandant.">
      <form onSubmit={submit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Navire" htmlFor="lp-navire" required>
            <select id="lp-navire" className={selectClass} value={navire} onChange={(e) => setNavire(e.target.value)}>
              {flotte.map((x) => <option key={x.nom} value={x.nom}>{x.nom}{x.imo ? ` (OMI ${x.imo})` : ""}</option>)}
            </select>
          </Field>
          <Field label="Port d'arrivée" htmlFor="lp-port" required>
            <select id="lp-port" className={selectClass} value={port} onChange={(e) => setPort(e.target.value)}>
              {PORTS_ENTREE.map((p) => <option key={p}>{p}</option>)}
            </select>
          </Field>
          <Field label="Arrivée prévue" htmlFor="lp-eta" required>
            <input id="lp-eta" type="datetime-local" className={inputClass} value={eta} onChange={(e) => setEta(e.target.value)} />
          </Field>
          <Field label="Port de provenance" htmlFor="lp-prov" required>
            <input id="lp-prov" className={inputClass} value={provenance} onChange={(e) => setProvenance(e.target.value)} placeholder="Ex. Douala (Cameroun)" />
          </Field>
          <Field label="Escales des 30 derniers jours" htmlFor="lp-escales">
            <input id="lp-escales" className={inputClass} value={escales30j} onChange={(e) => setEscales(e.target.value)} placeholder="Ex. Douala, Kribi" />
          </Field>
          <Field label="Nom du commandant" htmlFor="lp-cdt" required>
            <input id="lp-cdt" className={inputClass} value={commandant} onChange={(e) => setCommandant(e.target.value)} />
          </Field>
          <Field label="Équipage à bord" htmlFor="lp-eq" required>
            <input id="lp-eq" type="number" min={1} className={inputClass} value={equipage} onChange={(e) => setEquipage(e.target.value)} />
          </Field>
          <Field label="Passagers" htmlFor="lp-pax">
            <input id="lp-pax" type="number" min={0} className={inputClass} value={passagers} onChange={(e) => setPassagers(e.target.value)} />
          </Field>
          <Field label="Déclaration maritime de santé signée" htmlFor="lp-dms" required aide="dms">
            <input id="lp-dms" type="file" accept=".pdf,image/*" className={cn(inputClass, "py-1.5")} onChange={(e) => setDmsScan(e.target.files?.[0]?.name)} />
          </Field>
        </div>

        <fieldset className="rounded-lg border p-4">
          <legend className="px-1 text-sm font-semibold text-primary">Questions de la déclaration maritime de santé</legend>
          <ul className="space-y-2">
            {QUESTIONS_DMS.map((q) => (
              <li key={q.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span>{q.libelle}</span>
                <span className="inline-flex overflow-hidden rounded-md border text-xs font-semibold" role="radiogroup" aria-label={q.libelle}>
                  {[false, true].map((v) => (
                    <button key={String(v)} type="button" role="radio" aria-checked={dms[q.id] === v} onClick={() => setDms({ ...dms, [q.id]: v })} className={cn("px-3 py-1", dms[q.id] === v ? (v ? "bg-destructive text-destructive-foreground" : "bg-success text-white") : "bg-card hover:bg-muted")}>
                      {v ? "Oui" : "Non"}
                    </button>
                  ))}
                </span>
              </li>
            ))}
          </ul>
          <label className="mt-3 block text-xs font-medium">
            Observations du commandant
            <textarea className={cn(textareaClass, "mt-1")} value={dms.observations} onChange={(e) => setDms({ ...dms, observations: e.target.value })} placeholder="Précisez tout « Oui » : symptômes, isolement, mesures prises à bord…" />
          </label>
        </fieldset>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {manques.length > 0 && <span className="mr-auto text-xs text-muted-foreground">À compléter : {manques.join(", ")}</span>}
          <Button type="button" variant="ghost" onClick={onFini}>Annuler</Button>
          <Button type="submit" variant="gold" disabled={manques.length > 0}><Send /> Déposer la demande</Button>
        </div>
      </form>
    </Panel>
  );
}
