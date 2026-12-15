// Règles métier pures (testées dans src/test/dgmm-rules.test.ts).

export type Role =
  | "directeur_gm"
  | "rh_marine"
  | "medecin"
  | "gestionnaire_medical"
  | "admin_systeme"
  | "inspecteur_securite";

export type Permission =
  | "dashboard"
  | "marins"
  | "marins.enroler"
  | "marins.transmettre"
  | "marins.viser"
  | "livrets.delivrer"
  | "visites"
  | "visites.saisir"
  | "visites.signer"
  | "certificats.imprimer"
  | "audit"
  | "embarquements"
  | "embarquements.valider"
  | "roles.lecture"
  | "systeme"
  | "contrats"
  | "contrats.valider"
  | "alertes"
  | "alertes.traiter"
  | "navires"
  | "navires.inspection"
  | "navires.viser"
  | "medecins"
  | "medecins.instruire"
  | "medecins.assermenter"
  | "libre_pratique"
  | "libre_pratique.decider";

/**
 * Matrice des droits (RBAC) :
 * - Directeur des Gens de Mer : visa régalien, délivrance du livret, audit et supervision.
 * - RH Marine (Agent DGMM, siège ou station) : instruction et enrôlement, sans visa ni livret.
 * - Médecin du travail : tableau de bord santé, fiches en lecture seule, saisie et signature des visites,
 *   impression des certificats.
 * - Gestionnaire médical : tableau de bord santé, fiches en lecture seule, saisie des visites (sans signature),
 *   impression des certificats.
 * - Libre pratique : décidée par le médecin du service de santé des gens de mer ; consultée par le
 *   gestionnaire médical, le Directeur des Gens de Mer et l'inspecteur de la sécurité des navires.
 */
const PERMISSIONS: Record<Role, Permission[]> = {
  directeur_gm: [
    "dashboard",
    "marins",
    "marins.viser",
    "livrets.delivrer",
    "visites",
    "audit",
    "embarquements",
    "embarquements.valider",
    "roles.lecture",
    "contrats",
    "contrats.valider",
    "alertes",
    "alertes.traiter",
    "navires",
    "navires.viser",
    "medecins",
    "medecins.assermenter",
    "libre_pratique",
  ],
  rh_marine: [
    "dashboard",
    "marins",
    "marins.enroler",
    "marins.transmettre",
    "embarquements",
    "embarquements.valider",
    "roles.lecture",
    "contrats",
    "contrats.valider",
    "navires",
    "navires.viser",
    "medecins",
    "medecins.instruire",
  ],
  medecin: [
    "dashboard",
    "marins",
    "visites",
    "visites.saisir",
    "visites.signer",
    "certificats.imprimer",
    "libre_pratique",
    "libre_pratique.decider",
  ],
  gestionnaire_medical: [
    "dashboard",
    "marins",
    "visites",
    "visites.saisir",
    "certificats.imprimer",
    "libre_pratique",
  ],
  // Administrateur système : supervision et réglages, sans acte métier (ni visa, ni signature).
  admin_systeme: ["dashboard", "marins", "visites", "roles.lecture", "systeme", "navires"],
  // Inspecteur de la sécurité des navires (seul inspecteur du portail) : inspection à bord et
  // scellement des certificats (le navire ne passe au vert qu'après le visa du RH), validation
  // des contrats d'engagement, traitement des alertes des marins (inspection d'urgence, clôture).
  inspecteur_securite: ["marins", "navires", "navires.inspection", "roles.lecture", "contrats", "contrats.valider", "alertes", "alertes.traiter", "libre_pratique"],
};

/** Profil de tableau de bord : pilotage administratif ou santé. */
export function profil(role: Role): "pilotage" | "medical" {
  return role === "medecin" || role === "gestionnaire_medical" ? "medical" : "pilotage";
}

export function can(role: Role | undefined, perm: Permission): boolean {
  if (!role) return false;
  return PERMISSIONS[role].includes(perm);
}

export const DAY = 24 * 60 * 60 * 1000;

export type CertStatus = "valide" | "expire_bientot" | "expire" | "aucun";

/** Un certificat est « à renouveler » s'il expire dans 30 jours ou moins. */
export function certificateStatus(
  validUntil: string | undefined | null,
  now: Date = new Date(),
): CertStatus {
  if (!validUntil) return "aucun";
  const end = new Date(validUntil + "T23:59:59").getTime();
  const diff = end - now.getTime();
  if (diff < 0) return "expire";
  if (diff <= 30 * DAY) return "expire_bientot";
  return "valide";
}

/** Une inscription est « en souffrance » après plus de 7 jours d'attente. */
export function isOverdueRegistration(createdAt: string, now: Date = new Date()): boolean {
  return now.getTime() - new Date(createdAt).getTime() > 7 * DAY;
}

export function ageFrom(dateNaissance: string | undefined, now: Date = new Date()): number | null {
  if (!dateNaissance) return null;
  const d = new Date(dateNaissance);
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age;
}

export function ageBracket(age: number | null): string {
  if (age === null) return "Non renseigné";
  if (age < 25) return "Moins de 25 ans";
  if (age < 35) return "25 à 34 ans";
  if (age < 45) return "35 à 44 ans";
  if (age < 55) return "45 à 54 ans";
  return "55 ans et plus";
}

/* ---------- Règles du dossier technique DGMM ---------- */

export type EtatEcheance = "valide" | "expire_bientot" | "expire";

/** État du certificat et nombre de jours restants avant l'échéance (négatif si expiré). */
export function evaluateCertStatus(
  dateExpirationStr: string,
  now: Date = new Date(),
): { status: EtatEcheance; joursRestants: number } {
  const exp = new Date(
    dateExpirationStr.length === 10 ? `${dateExpirationStr}T23:59:59` : dateExpirationStr,
  ).getTime();
  const diffDays = Math.ceil((exp - now.getTime()) / DAY);
  if (diffDays < 0) return { status: "expire", joursRestants: diffDays };
  if (diffDays <= 30) return { status: "expire_bientot", joursRestants: diffDays };
  return { status: "valide", joursRestants: diffDays };
}

/** Règle d'éligibilité à l'émission du Livret Maritime DGMM (double validation). */
export function canIssueLivret(marin: { validationAdmin: string; validationMedicale: string }): {
  canIssue: boolean;
  motif?: string;
} {
  if (marin.validationAdmin !== "validee")
    return { canIssue: false, motif: "Validation administrative DGMM requise." };
  if (marin.validationMedicale !== "validee")
    return { canIssue: false, motif: "Certificat médical STCW valide requis." };
  return { canIssue: true };
}

/** Libellé court du délai restant : « dans 12 j », « expiré depuis 5 j ». */
export function libelleJours(j: number): string {
  if (j < 0) return `expiré depuis ${-j} j`;
  if (j === 0) return "expire aujourd'hui";
  return `dans ${j} j`;
}
