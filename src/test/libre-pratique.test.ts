import { describe, expect, it } from "vitest";
import { CERTIFICATS_NAVIRE, type Inspection, type SaisieCertificat } from "@/lib/dgmm/navires";
import { certificatSanitaire, controlesLP, manquesDemande, operationsAutorisees, radioPossible, type DemandeLP } from "@/lib/dgmm/librePratique";
import { can } from "@/lib/dgmm/rules";

const certs = (echeanceSanitaire: string): Record<string, SaisieCertificat> =>
  Object.fromEntries(CERTIFICATS_NAVIRE.map((c) => [c.id, c.id === "sanitaire" ? { conforme: true, scan: "s.pdf", dureeMois: 6, effet: "2026-06-01", echeance: echeanceSanitaire, variante: "Exemption de contrôle (SSCEC)" } : { conforme: true }]));

const insp = (p: Partial<Inspection> = {}): Inspection => ({
  id: 1, numero: "INS-1", navireId: "IMO9381201", navire: "MV Ogooué", imo: "9381201", armateur: "SNAT Gabon", date: "2026-06-01", port: "Owendo",
  inspecteur: "Inspecteur", commandant: "Cdt", rapport: "r.pdf", certificats: certs("2026-12-01"), statut: "vise", scelleLe: "2026-06-01T10:00:00Z", sceau: "", ...p,
});

const demande = (p: Partial<DemandeLP> = {}): DemandeLP => ({
  id: 1, numero: "LP-1", navireId: "IMO9381201", navire: "MV Ogooué", imo: "9381201", armateur: "SNAT Gabon", pavillon: "Gabon", port: "Owendo",
  eta: "2026-11-20T08:00", provenance: "Douala", escales30j: "", equipage: 12, passagers: 0, commandant: "Cdt X",
  dms: { malades: false, deces: false, suspicion: false, vecteurs: false, embarquementsEnRoute: false, observations: "" },
  dmsScan: "dms.pdf", deposeeLe: "2026-11-19T08:00:00Z", statut: "deposee", ...p,
});

describe("libre pratique", () => {
  it("accorde par radio quand la DMS est vierge et le SSCEC valide à l'arrivée", () => {
    expect(radioPossible(controlesLP(demande(), [insp()]))).toBe(true);
  });

  it("exige une visite si un malade est déclaré", () => {
    const c = controlesLP(demande({ dms: { malades: true, deces: false, suspicion: false, vecteurs: false, embarquementsEnRoute: false, observations: "" } }), [insp()]);
    expect(radioPossible(c)).toBe(false);
  });

  it("exige une visite si le certificat sanitaire expire avant l'arrivée", () => {
    expect(radioPossible(controlesLP(demande({ eta: "2026-12-02T08:00" }), [insp()]))).toBe(false);
  });

  it("ne retient que le certificat d'une inspection visée", () => {
    expect(certificatSanitaire([insp({ statut: "en_attente_visa" })], "IMO9381201")).toBeNull();
    expect(certificatSanitaire([insp()], "IMO9381201")?.echeance).toBe("2026-12-01");
  });

  it("refuse une demande sans DMS signée", () => {
    expect(manquesDemande({ ...demande(), dmsScan: undefined })).toContain("Déclaration maritime de santé signée (scan)");
  });

  it("n'autorise les opérations qu'une fois la libre pratique accordée", () => {
    expect(operationsAutorisees("accordee")).toBe(true);
    expect(operationsAutorisees("visite_requise")).toBe(false);
  });

  it("réserve la décision au médecin", () => {
    expect(can("medecin", "libre_pratique.decider")).toBe(true);
    expect(can("gestionnaire_medical", "libre_pratique.decider")).toBe(false);
    expect(can("directeur_gm", "libre_pratique")).toBe(true);
    expect(can("rh_marine", "libre_pratique")).toBe(false);
  });
});
