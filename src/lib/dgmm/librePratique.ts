import { useSyncExternalStore } from "react";
import { TOUS_NAVIRES } from "@/lib/dgmm/maritime";
import { idNavire, type Inspection } from "@/lib/dgmm/navires";
import { empreinte, journaliser } from "@/lib/dgmm/store";

/**
 * Libre pratique (free pratique) : autorisation sanitaire donnée à un navire venant de l'étranger
 * d'entrer au port, de débarquer son équipage et de commencer ses opérations commerciales.
 *
 * 1. Avant l'arrivée, l'armateur (ou son consignataire) dépose la demande : port, heure d'arrivée
 *    prévue, provenance et escales des 30 derniers jours, effectif à bord et réponses de la
 *    déclaration maritime de santé (DMS) signée par le commandant.
 * 2. Le service de santé des gens de mer contrôle la DMS et le certificat de contrôle sanitaire
 *    du navire (SSCEC / SSCC), puis :
 *    - accorde la libre pratique « par radio », sans visite, si rien n'est à signaler ;
 *    - ou exige une visite sanitaire à bord : aucun débarquement ni opération jusqu'à la visite ;
 *    - après la visite, accorde la libre pratique (avec d'éventuelles mesures) ou la refuse
 *      (isolement, quarantaine, désinfection…).
 * La décision favorable est scellée par une empreinte : toute modification ultérieure se voit.
 *
 * Références : Règlement sanitaire international (OMS, 2005), articles 28 et 37 et annexe 8.
 */

export type StatutLP = "deposee" | "visite_requise" | "accordee" | "refusee";
export type ModeLP = "radio" | "apres_visite";

export const PORTS_ENTREE = ["Owendo", "Port-Gentil", "Libreville", "Mayumba"] as const;

export interface ReponsesDMS {
  /** Malade(s) à bord, ou débarqué(s) pendant le voyage. */
  malades: boolean;
  deces: boolean;
  /** Cas suspect de maladie contagieuse (fièvre, éruption, diarrhée, ictère…). */
  suspicion: boolean;
  /** Rongeurs ou insectes vecteurs constatés à bord. */
  vecteurs: boolean;
  /** Personne embarquée en cours de voyage ou passager clandestin. */
  embarquementsEnRoute: boolean;
  observations: string;
}

export interface DecisionLP {
  par: string;
  le: string;
  mode?: ModeLP | undefined;
  /** Mesures imposées (accord) ou motif (refus, visite exigée). */
  texte?: string | undefined;
}

export interface DemandeLP {
  id: number;
  numero: string;
  navireId: string;
  navire: string;
  imo: string;
  armateur: string;
  pavillon: string;
  port: string;
  /** Arrivée prévue (AAAA-MM-JJTHH:mm). */
  eta: string;
  provenance: string;
  escales30j: string;
  equipage: number;
  passagers: number;
  commandant: string;
  dms: ReponsesDMS;
  /** Nom du fichier de la DMS signée. */
  dmsScan?: string | undefined;
  deposeeLe: string;
  statut: StatutLP;
  visiteExigee?: DecisionLP | undefined;
  decision?: DecisionLP | undefined;
  sceau?: string | undefined;
}

export const STATUT_LP: Record<StatutLP, { libelle: string; ton: string; point: string }> = {
  deposee: { libelle: "Demande déposée — en instruction", ton: "bg-gold/20 text-primary", point: "bg-gold" },
  visite_requise: { libelle: "Visite sanitaire à bord exigée", ton: "bg-warning/15 text-warning", point: "bg-warning" },
  accordee: { libelle: "Libre pratique accordée", ton: "bg-success/12 text-success", point: "bg-success" },
  refusee: { libelle: "Libre pratique refusée", ton: "bg-destructive/12 text-destructive", point: "bg-destructive" },
};

export const QUESTIONS_DMS: { id: keyof Omit<ReponsesDMS, "observations">; libelle: string }[] = [
  { id: "malades", libelle: "Un malade à bord, ou débarqué pendant le voyage ?" },
  { id: "deces", libelle: "Un décès à bord pendant le voyage (hors accident) ?" },
  { id: "suspicion", libelle: "Un cas suspect de maladie contagieuse (fièvre, éruption, diarrhée, ictère) ?" },
  { id: "vecteurs", libelle: "Des rongeurs ou insectes vecteurs constatés à bord ?" },
  { id: "embarquementsEnRoute", libelle: "Une personne embarquée en cours de route ou un passager clandestin ?" },
];

/* ---------- Règles ---------- */

/** Certificat de contrôle sanitaire du navire (SSCEC / SSCC) relevé à la dernière inspection visée. */
export function certificatSanitaire(inspections: Inspection[], navireId: string): { echeance: string; variante?: string | undefined; inspection: string } | null {
  const derniere = inspections
    .filter((i) => i.navireId === navireId && i.statut === "vise")
    .sort((a, b) => b.scelleLe.localeCompare(a.scelleLe))[0];
  const c = derniere?.certificats["sanitaire"];
  if (!derniere || !c?.conforme || !c.echeance) return null;
  return { echeance: c.echeance, variante: c.variante, inspection: derniere.numero };
}

export interface ControleLP {
  libelle: string;
  ok: boolean;
  detail: string;
}

/** Contrôles du service de santé avant la décision. */
export function controlesLP(d: DemandeLP, inspections: Inspection[]): ControleLP[] {
  const declares = QUESTIONS_DMS.filter((q) => d.dms[q.id]);
  const cert = certificatSanitaire(inspections, d.navireId);
  const jourArrivee = d.eta.slice(0, 10);
  const certOk = !!cert && cert.echeance >= jourArrivee;
  return [
    { libelle: "Déclaration maritime de santé signée par le commandant", ok: !!d.dmsScan && !!d.commandant.trim(), detail: d.dmsScan ? `${d.dmsScan} · Cdt ${d.commandant || "non renseigné"}` : "DMS non jointe" },
    { libelle: "Aucun malade, décès ni cas suspect déclaré", ok: !d.dms.malades && !d.dms.deces && !d.dms.suspicion, detail: declares.filter((q) => q.id === "malades" || q.id === "deces" || q.id === "suspicion").map((q) => q.libelle.replace(/ \?$/, "")).join(" · ") || "Rien à déclarer" },
    { libelle: "Aucun vecteur ni embarquement en cours de route", ok: !d.dms.vecteurs && !d.dms.embarquementsEnRoute, detail: declares.filter((q) => q.id === "vecteurs" || q.id === "embarquementsEnRoute").map((q) => q.libelle.replace(/ \?$/, "")).join(" · ") || "Rien à déclarer" },
    {
      libelle: "Certificat de contrôle sanitaire (SSCEC / SSCC) valide à l'arrivée",
      ok: certOk,
      detail: !cert ? "Aucun certificat relevé par l'inspection DGMM" : `${cert.variante ?? "Certificat"} · échéance le ${new Date(cert.echeance + "T12:00:00").toLocaleDateString("fr-FR")}${certOk ? "" : " : expiré à l'arrivée"}`,
    },
  ];
}

/** Libre pratique par radio possible si tous les contrôles sont satisfaits ; sinon visite à bord. */
export const radioPossible = (c: ControleLP[]) => c.every((x) => x.ok);

/** Ce qui manque pour déposer la demande. */
export function manquesDemande(d: Pick<DemandeLP, "navireId" | "port" | "eta" | "provenance" | "commandant" | "equipage" | "dmsScan">): string[] {
  const m: string[] = [];
  if (!d.navireId) m.push("Navire");
  if (!d.port) m.push("Port d'arrivée");
  if (!d.eta) m.push("Date et heure d'arrivée prévues");
  if (!d.provenance.trim()) m.push("Port de provenance");
  if (!d.commandant.trim()) m.push("Nom du commandant");
  if (!(d.equipage > 0)) m.push("Effectif de l'équipage");
  if (!d.dmsScan) m.push("Déclaration maritime de santé signée (scan)");
  return m;
}

/** Les opérations à quai (débarquement, manutention) sont-elles autorisées ? */
export const operationsAutorisees = (s: StatutLP) => s === "accordee";

/* ---------- Stockage ---------- */

const KEY = "dgmm-libre-pratique-v1";
const VIDE: DemandeLP[] = [];
const listeners = new Set<() => void>();
let cache: DemandeLP[] | null = null;

const contenu = (d: DemandeLP) => JSON.stringify([d.numero, d.navireId, d.port, d.eta, d.provenance, d.escales30j, d.equipage, d.passagers, d.commandant, d.dms, d.dmsScan, d.decision?.par, d.decision?.le, d.decision?.mode, d.decision?.texte]);
export const sceauIntactLP = (d: DemandeLP): boolean | null => (d.sceau ? empreinte(contenu(d)) === d.sceau : null);
const numero = (id: number) => `LP-${new Date().getFullYear()}-${String(id).padStart(4, "0")}`;

const SANS_RIEN: ReponsesDMS = { malades: false, deces: false, suspicion: false, vecteurs: false, embarquementsEnRoute: false, observations: "" };

/** Jeu de démonstration : deux demandes à instruire (dont une avec un malade), une visite exigée, une accordée. */
function exemples(): DemandeLP[] {
  const dans = (h: number) => { const d = new Date(Date.now() + h * 3_600_000); d.setMinutes(0, 0, 0); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); };
  const il_y_a = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
  const nav = (nom: string) => TOUS_NAVIRES.find((n) => n.nom === nom) ?? TOUS_NAVIRES[0]!;
  const base = (id: number, nom: string, p: Partial<DemandeLP>): DemandeLP => {
    const n = nav(nom);
    return {
      id, numero: numero(id), navireId: idNavire(n.imo, n.nom), navire: n.nom, imo: n.imo, armateur: n.armateur, pavillon: n.pavillon,
      port: "Owendo", eta: dans(12), provenance: "Pointe-Noire (Congo)", escales30j: "Pointe-Noire, Malabo", equipage: 14, passagers: 0,
      commandant: "Commandant de bord", dms: SANS_RIEN, dmsScan: "dms-signee.pdf", deposeeLe: il_y_a(3), statut: "deposee", ...p,
    };
  };
  const accordee = base(1, "Bourbon Liberty 231", {
    port: "Port-Gentil", eta: dans(-30), provenance: "Lagos (Nigeria)", escales30j: "Lagos, São Tomé", equipage: 12, deposeeLe: il_y_a(40), statut: "accordee",
    decision: { par: "Dr MOUGOULA Christian", le: il_y_a(33), mode: "radio" },
  });
  accordee.sceau = empreinte(contenu(accordee));
  return [
    base(4, "MV Ogooué", { eta: dans(8), provenance: "Douala (Cameroun)", escales30j: "Douala, Kribi", equipage: 18, dms: { ...SANS_RIEN, malades: true, observations: "Un matelot fiévreux depuis deux jours, isolé en cabine." } }),
    base(3, "Bourbon Explorer 512", { port: "Port-Gentil", eta: dans(20), provenance: "Abidjan (Côte d'Ivoire)", escales30j: "Abidjan, Takoradi, Lomé", equipage: 22, passagers: 6 }),
    base(2, "MV Komo", { eta: dans(-2), provenance: "Luanda (Angola)", escales30j: "Luanda, Soyo", equipage: 16, deposeeLe: il_y_a(20), statut: "visite_requise", dms: { ...SANS_RIEN, vecteurs: true, observations: "Traces de rongeurs en cambuse." }, visiteExigee: { par: "Dr MOUGOULA Christian", le: il_y_a(6), texte: "Rongeurs déclarés : contrôle de la cambuse avant tout débarquement." } }),
    accordee,
  ];
}

function lire(): DemandeLP[] {
  if (typeof window === "undefined") return VIDE;
  if (!cache) {
    try {
      const brut = window.localStorage.getItem(KEY);
      cache = brut ? (JSON.parse(brut) as DemandeLP[]) : exemples();
    } catch {
      cache = [];
    }
  }
  return cache;
}
function ecrire(l: DemandeLP[]): string | null {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(l));
  } catch {
    return "Espace de stockage plein : impossible d'enregistrer la demande.";
  }
  cache = l;
  listeners.forEach((f) => f());
  return null;
}

export function useLibrePratique(): DemandeLP[] {
  return useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, lire, () => VIDE);
}
export const getLibrePratique = () => lire();

/* ---------- Actions (inscrites au journal d'audit) ---------- */

export type NouvelleDemandeLP = Omit<DemandeLP, "id" | "numero" | "deposeeLe" | "statut" | "visiteExigee" | "decision" | "sceau">;
const cible = (d: Pick<DemandeLP, "navire" | "imo">) => `${d.navire}${d.imo ? ` (OMI ${d.imo})` : ""}`;

export function deposerDemandeLP(d: NouvelleDemandeLP): DemandeLP | string {
  const manques = manquesDemande(d);
  if (manques.length) return `Demande incomplète : ${manques[0]}`;
  const l = lire();
  const id = Math.max(0, ...l.map((x) => x.id)) + 1;
  const n: DemandeLP = { ...d, id, numero: numero(id), deposeeLe: new Date().toISOString(), statut: "deposee" };
  const err = ecrire([n, ...l]);
  if (err) return err;
  journaliser(`Armateur ${d.armateur}`, `Demande de libre pratique ${n.numero} déposée (${d.port})`, cible(d));
  return n;
}

function maj(id: number, f: (d: DemandeLP) => DemandeLP): DemandeLP | null {
  const l = lire();
  const d = l.find((x) => x.id === id);
  if (!d) return null;
  const n = f(d);
  ecrire(l.map((x) => (x.id === id ? n : x)));
  return n;
}

/** Accord par radio (sans visite) ou après la visite à bord. */
export function accorderLP(id: number, par: string, mode: ModeLP, mesures?: string) {
  const d = maj(id, (d) => {
    if (d.statut === "accordee" || d.statut === "refusee") return d;
    const s: DemandeLP = { ...d, statut: "accordee", decision: { par, le: new Date().toISOString(), mode, texte: mesures?.trim() || undefined } };
    return { ...s, sceau: empreinte(contenu(s)) };
  });
  if (d?.statut === "accordee") journaliser(par, `Libre pratique ${d.numero} accordée ${mode === "radio" ? "par radio, sans visite" : "après visite sanitaire à bord"}`, cible(d));
}

export function exigerVisiteLP(id: number, par: string, motif: string) {
  const d = maj(id, (d) => (d.statut === "deposee" ? { ...d, statut: "visite_requise", visiteExigee: { par, le: new Date().toISOString(), texte: motif.trim() } } : d));
  if (d) journaliser(par, `Visite sanitaire à bord exigée avant la libre pratique ${d.numero} : ${motif.trim()}`, cible(d));
}

export function refuserLP(id: number, par: string, motif: string) {
  const d = maj(id, (d) => (d.statut === "deposee" || d.statut === "visite_requise" ? { ...d, statut: "refusee", decision: { par, le: new Date().toISOString(), texte: motif.trim() } } : d));
  if (d) journaliser(par, `Libre pratique ${d.numero} refusée : ${motif.trim()}`, cible(d));
}

/** Arrivée prévue lisible : « 12 déc. 2026 à 14 h 00 ». */
export function libelleEta(eta: string): string {
  const d = new Date(eta);
  return `${d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })} à ${d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }).replace(":", " h ")}`;
}
