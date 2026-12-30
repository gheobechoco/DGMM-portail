import type { ReactNode } from "react";
import { QRCodeSVG } from "qrcode.react";
import { lienCertificat } from "@/lib/dgmm/jetonQr";
import { Cachet } from "@/components/dgmm/Cachet";
import { MedicalCertificateHeader } from "@/components/dgmm/MedicalCertificateHeader";
import {
  codeValidation,
  empreinte,
  etatCertificat,
  isInapte,
  type Marin,
  type OuiNon,
  type Visite,
} from "@/lib/dgmm/store";

function verifierVisa(m: Marin | undefined) {
  if (!m || m.validationAdmin !== "validee") return null;
  return (
    [...(m.historique ?? [])]
      .reverse()
      .find((e) => e.type === "admin" && /accordée/.test(e.action)) ?? {
      date: m.modifieLe,
      auteur: "DGMM",
      action: "",
      type: "admin" as const,
    }
  );
}

/** Dernier visa DGMM, partagé avec la page publique de vérification du certificat. */
export function visaDgmm(m: Marin | undefined) {
  return verifierVisa(m);
}

function coche(oui: boolean) {
  return (
    <span className="medical-checkbox" aria-label={oui ? "Oui" : "Non"}>
      {oui ? "✓" : ""}
    </span>
  );
}

function Reponse({ value }: { value: OuiNon | undefined }) {
  return (
    <span className="medical-answer">
      {coche(value === "oui")} Oui / Yes
      <span className="medical-answer-gap" />
      {coche(value === "non")} Non / No
    </span>
  );
}

function moisDeValidite(debut: string, fin: string) {
  if (!debut || !fin) return "—";
  const a = new Date(`${debut}T00:00:00`);
  const b = new Date(`${fin}T00:00:00`);
  let mois = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
  if (b.getDate() < a.getDate()) mois -= 1;
  return String(Math.max(0, mois));
}

function dateCertificat(value: string | undefined) {
  if (!value) return "—";
  const [year, month, day] = value.slice(0, 10).split("-");
  if (!year || !month || !day) return "—";
  return `${day}/${month}/${year}`;
}

function DecisionOption({ checked, children }: { checked: boolean; children: ReactNode }) {
  return (
    <div className="medical-decision-option">
      {coche(checked)}
      <span>{children}</span>
    </div>
  );
}

/** Certificat médical maritime bilingue, mis en page selon le formulaire DGMM fourni. */
export function CertificatDocument({ v, m }: { v: Visite; m: Marin | undefined }) {
  const etat = etatCertificat(v);
  const code = m ? codeValidation(v, m.nip) : "";
  const visa = verifierVisa(m);
  const verifyUrl = lienCertificat(code, {
    t: "c",
    num: v.numero,
    nom: m ? `${m.nom} ${m.prenom}` : "",
    nip: m?.nip ?? "",
    fct: m?.profession,
    nee: m?.dateNaissance,
    nat: m?.nationalite,
    v: v.stcw.verdict,
    del: v.stcw.dateDelivrance || v.traiteLe.slice(0, 10),
    fin: v.stcw.validJusquau,
    res: v.stcw.verdict === "apte_restrictions" ? v.stcw.details?.slice(0, 80) : undefined,
    med: v.signataire,
    visa: visa ? `${visa.auteur} · ${visa.date.slice(0, 10)}` : undefined,
    rev: v.revoquee ? 1 : undefined,
  });
  const signature = v.signee
    ? empreinte(
        `${code}|${v.signataire}|${v.traiteLe}|${v.stcw.verdict}|${v.stcw.validJusquau}`,
      ).toUpperCase()
    : "";
  const restrictionVeille = v.stcw.verdict === "apte_restrictions" && v.stcw.veille === "non";
  const restrictionAutre = v.stcw.verdict === "apte_restrictions" && !restrictionVeille;
  const dateDelivrance = v.stcw.dateDelivrance || v.traiteLe.slice(0, 10);
  const nationalite = m?.nationalite === "Gabonaise" ? "Gabon" : m?.nationalite || "—";
  const sexe = m?.sexe === "F" ? "F" : m?.sexe === "M" ? "M" : "—";

  return (
    <article
      className={`medical-certificate print-sheet relative mx-auto overflow-hidden bg-white text-[#111] ${
        etat === "brouillon" || etat === "revoque" ? "medical-certificate-marked" : ""
      }`}
    >
      {(etat === "revoque" || etat === "brouillon") && (
        <div className="medical-certificate-watermark" aria-hidden>
          {etat === "revoque" ? "RÉVOQUÉ" : "BROUILLON"}
        </div>
      )}
      <MedicalCertificateHeader />

      <section className="medical-section">
        <h2>
          I. RENSEIGNEMENTS / <span>APPLICANT PARTICULARS</span>
        </h2>
        <div className="medical-grid medical-applicant">
          <div className="medical-cell">
            <span>
              Prénoms / <i>First Name</i> :
            </span>{" "}
            {m?.prenom || "—"}
          </div>
          <div className="medical-cell">
            <span>
              Nom / <i>Name</i>:
            </span>{" "}
            {m?.nom || "—"}
          </div>
          <div className="medical-cell">
            <span>
              Fonction / <i>Position</i> :
            </span>{" "}
            {m?.profession || "—"}
          </div>
          <div className="medical-cell">
            <span>
              Date de naissance (jj/mm/aa) / <i>Date of birth (dd/mm/yy)</i> :
            </span>
            <br />
            {dateCertificat(m?.dateNaissance)}
          </div>
          <div className="medical-cell">
            <span>
              Sexe / <i>Sex</i> :
            </span>{" "}
            {sexe}
          </div>
          <div className="medical-cell">
            <span>
              Nationalité / <i>Nationality</i> :
            </span>{" "}
            {nationalite}
          </div>
          <div className="medical-cell medical-identity-check">
            <span>
              Documents d'identité vérifiés sur le lieu de l'examen /{" "}
              <i>Identification of ID checked at time of examination</i> :
            </span>
            <Reponse value={v.stcw.identiteVerifiee} />
          </div>
        </div>
      </section>

      <section className="medical-section">
        <h2>
          II. EXAMEN MEDICAL / <span>MEDICAL EXAMINATION</span> - Les examens ci-dessous sont
          obligatoires. (Si nécessaire les résultats complets peuvent être joints à ce certificat).
          Le médecin agréé doit prendre en compte l'examen suivant pour confirmer si le marin est
          apte à travailler /{" "}
          <span>
            The below examinations are mandatory. (If needed full results can be attached to this
            report). The recognized practitioner shall take the following exam into account to
            confirm if the seafarer is declared fit for the duties.
          </span>
        </h2>
        <p className="medical-intro">
          En tant que praticien médical agréé, je confirme que les critères d'aptitudes suivant ont
          été évalués et répondent aux normes /{" "}
          <i>
            As recognized medical practitioner, I confirm that the following fitness criteria have
            been assessed and meet the standards
          </i>
        </p>
        <div className="medical-grid medical-criteria">
          <div className="medical-cell">
            Acuité visuelle aux normes STCW, Sect. A-1/9 /{" "}
            <i>Visual acuity meeting standards STCW, Sect A-1/9</i>
          </div>
          <div className="medical-cell medical-response">
            <Reponse value={v.stcw.acuiteVisuelle} />
          </div>
          <div className="medical-cell">
            Acuité auditive sans aide / <i>Unaided hearing acuity</i>
          </div>
          <div className="medical-cell medical-response">
            <Reponse value={v.stcw.auditiveSansAide} />
          </div>
          <div className="medical-cell">
            Acuité auditive aux normes STCW, Sect. A-1/9 /{" "}
            <i>Hearing acuity meeting standards STCW, Sect A-1/9</i>
          </div>
          <div className="medical-cell medical-response">
            <Reponse value={v.stcw.acuiteAuditive} />
          </div>
          <div className="medical-cell">
            Perception des couleurs aux normes STCW, Sect. A-1/9 /{" "}
            <i>Color vision meeting standards STCW, Sect A-1/9</i>
          </div>
          <div className="medical-cell medical-response">
            <Reponse value={v.stcw.couleurs} />
          </div>
          <div className="medical-cell medical-full">
            Date du dernier test de perception des couleurs (jj/mm/aa) /{" "}
            <i>Date of last colour vision (dd/mm/yy)</i>: {dateCertificat(v.stcw.dateTestCouleurs)}
          </div>
          <div className="medical-cell medical-full">
            Aptes aux tâches liées à la veille / <i>Fit for look-out duties</i>:
            <Reponse value={v.stcw.veille} />
          </div>
          <div className="medical-cell medical-full">
            Aides visuelles (lunettes, lentilles de contact) /{" "}
            <i>Visual Aid(s) (Spectacles, Contact Lenses)</i>:
            <Reponse value={v.stcw.aidesVisuelles} />
          </div>
        </div>
      </section>

      <section className="medical-section">
        <h2>
          III. DECISION MEDICALE (En tant que médecin praticien agréé, je reconnais avoir évalué le
          marin conformément à la réglementation nationale et aux Conventions : OIT N°147/OIT N°73,
          STCW 78/95 Reg. I/9 et Guides OIT/OMS/D.2/1997) /{" "}
          <span>
            MEDICAL DECISION (As recognized medical practitioner, I recognize that I have evaluated
            the mentioned Seafarer according to national law and Conventions: ILO N°147/ILO N°73,
            STCW 78/95 Reg. I/9 and Guidelines ILO/WHO/D.2/1997)
          </span>
        </h2>
        <div className="medical-grid medical-condition">
          <div className="medical-cell">
            Le marin est exempt(e) d'affection, cliniquement décelable le jour de l'examen,
            susceptible d'être aggravée par le service à la mer, de le (la) rendre inapte au service
            à la mer ou de mettre en danger la santé des autres à bord. /{" "}
            <i>
              The seafarer is exempt of medical condition detectable at the date of the examination
              likely to be aggravated by service at sea or to render the seafarer unfit for such
              duties or to endanger the health of the persons on board.
            </i>
          </div>
          <div className="medical-cell medical-response">
            <Reponse value={v.stcw.exemptAffection} />
          </div>
        </div>
        <div className="medical-grid medical-decision">
          <div className="medical-cell medical-decision-label">
            Je certifie que le marin / <i>I certify that the Seafarer</i>
          </div>
          <div className="medical-cell medical-decision-list">
            <DecisionOption checked={v.stcw.verdict === "apte"}>
              Remplit les conditions médicales requises pour toutes les tâches à bord y compris la
              veille. Aucune restriction ou limitation concernant l'aptitude physique /{" "}
              <i>
                Meets the medical conditions for all duties on board including lookout. No
                restriction or limitation of fitness.
              </i>
            </DecisionOption>
            <DecisionOption checked={restrictionVeille}>
              Remplit les conditions médicales requises pour toutes les tâches n'impliquant pas les
              veilles sur le pont /{" "}
              <i>
                Meets the medical conditions required for all duties not involving lookout on deck.
              </i>
            </DecisionOption>
            <DecisionOption checked={restrictionAutre}>
              Est apte sous les restrictions suivantes : /{" "}
              <i>Is fit, subject to the following restrictions:</i>
              {restrictionAutre && v.stcw.details && (
                <strong className="medical-restrictions">{v.stcw.details}</strong>
              )}
            </DecisionOption>
            <DecisionOption checked={isInapte(v.stcw.verdict)}>
              Est inapte à la navigation / <i>Is unfit for service at sea.</i>
              {isInapte(v.stcw.verdict) && v.stcw.details && (
                <strong className="medical-restrictions">
                  {v.stcw.verdict === "inapte_temporaire" ? "Inaptitude temporaire : " : ""}
                  {v.stcw.details}
                </strong>
              )}
            </DecisionOption>
          </div>
          <div className="medical-cell medical-validity">
            <div>
              Date de délivrance (jj/mm/aa) / <i>Date of issue (dd/mm/yy)</i>:
              <strong>{dateCertificat(dateDelivrance)}</strong>
            </div>
            <div>
              Certificat valide jusqu'au (jj/mm/aa) / <i>Valid until</i>:
              <strong>{dateCertificat(v.stcw.validJusquau)}</strong>
            </div>
            <div>
              Valide / <i>Valid</i>
              <strong>{moisDeValidite(dateDelivrance, v.stcw.validJusquau)} MOIS / MONTHS</strong>
            </div>
          </div>
        </div>
      </section>

      <footer className="medical-grid medical-signatures">
        <div className="medical-cell">
          <div className="medical-signature-copy">
            Adresse, signature et cachet du médecin praticien agréé /{" "}
            <i>Address, signature and stamp of the authorized physician.</i>
          </div>
          <div className="medical-signature-details">
            <div>
              Le médecin praticien agréé / <i>The recognized practitioner</i>
              <strong>{v.signee ? v.signataire : v.praticien}</strong>
              {v.structure && <span>{v.structure}</span>}
              {v.agrement && <span>N° d'agrément : {v.agrement}</span>}
              {v.signee ? (
                <small>
                  Signé électroniquement le {dateCertificat(v.traiteLe)}
                  <br />
                  Empreinte : {signature}
                </small>
              ) : (
                <small>Non signé — sans valeur officielle</small>
              )}
            </div>
            <Cachet className="medical-stamp" />
          </div>
          <div className="medical-signature-line">
            Nom, signature et cachet / <i>Name, signature and stamp</i>
          </div>
          {v.signee && code && (
            <div className="medical-verification">
              <QRCodeSVG value={verifyUrl} size={36} fgColor="#0a192f" level="L" marginSize={1} />
              <span>Vérification · {code}</span>
            </div>
          )}
        </div>
        <div className="medical-cell">
          <div className="medical-signature-copy">
            Le marin confirme qu'il a été informé du contenu du certificat et du droit à un réexamen
            du dossier conformément au paragraphe 6 de la section A-I/9 du code STCW /{" "}
            <i>
              The Seafarer confirms that he has been informed of the content of the certificate and
              of the right to review in accordance with paragraph 6 of section A-I/9 of STCW Code.
            </i>
          </div>
          <div className="medical-seafarer-label">
            Le marin / <i>The Seafarer</i>
          </div>
          <div className="medical-signature-line">
            Nom, signature et cachet / <i>Name, signature and stamp</i>
          </div>
        </div>
      </footer>
    </article>
  );
}
