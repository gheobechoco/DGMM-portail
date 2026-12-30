import { Link, createFileRoute } from "@tanstack/react-router";
import { lienLivret } from "@/lib/dgmm/jetonQr";
import { QRCodeSVG } from "qrcode.react";
import type { ReactNode } from "react";
import { ArrowLeft, BookX } from "lucide-react";
import { RequirePerm } from "@/components/dgmm/Guard";
import { EmptyState } from "@/components/dgmm/Page";
import { MarinPhoto } from "@/components/dgmm/MarinBits";
import { ExportButton } from "@/components/dgmm/Anim";
import { station as stationRef } from "@/lib/dgmm/maritime";
import {
  formatDate,
  fullName,
  joursEmbarquement,
  lastCertificate,
  useMarins,
  useVisites,
  type Embarquement,
} from "@/lib/dgmm/store";

export const Route = createFileRoute("/espace/livrets/$id")({
  head: () => ({ meta: [{ title: "Livret professionnel maritime — GDM | DGMM" }] }),
  component: () => <RequirePerm perm="marins">{() => <LivretMaritime />}</RequirePerm>,
});

function DrapeauGabonais({ className }: { className: string }) {
  return (
    <img
      src="/drapeau-gabon-sceau-republique.png"
      alt="Drapeau gabonais avec le sceau de la République"
      className={className}
    />
  );
}

function LivretPage({
  page,
  children,
  className = "",
}: {
  page: number;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`livret-page relative min-h-[267mm] break-after-page overflow-hidden bg-white text-[#1d2a38] ${className}`}
    >
      {page > 1 && (
        <header className="flex items-center gap-3 border-b border-slate-200 px-7 py-2">
          <DrapeauGabonais className="h-[14mm] w-[21mm] object-cover" />
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#13294b]">
              République Gabonaise
            </div>
            <div className="text-[9px] text-slate-500">
              Direction Générale de la Marine Marchande · Livret professionnel maritime
            </div>
          </div>
        </header>
      )}
      {children}
      <div className="absolute bottom-3 left-0 right-0 text-center text-[9px] text-slate-500">
        Livret professionnel maritime gabonais · page {page}
      </div>
    </section>
  );
}

function LivretMaritime() {
  const { id } = Route.useParams();
  const m = useMarins().find((x) => x.id === Number(id));
  const visites = useVisites();
  if (!m || !m.livret) {
    return (
      <div className="rounded-xl border bg-card shadow-card">
        <EmptyState icon={BookX} title="Livret non délivré" />
      </div>
    );
  }

  const cert = lastCertificate(visites, m.id);
  const evt = m.historique?.find((e) => e.type === "livret");
  const dateDeliv = evt?.date ?? m.modifieLe;
  const movements = [...(m.embarquements ?? [])].sort((a, b) =>
    b.embarquement.localeCompare(a.embarquement),
  );
  const url = lienLivret({
    t: "l",
    nip: m.nip,
    nom: `${m.nom} ${m.prenom}`,
    nat: m.nationalite,
    fct: m.profession,
    liv: m.livret,
    fin: cert?.stcw.validJusquau,
    ok: m.validationAdmin === "validee" ? 1 : undefined,
    mer: movements
      .filter((e) => e.statut === "valide_dgmm")
      .reduce((sum, e) => sum + joursEmbarquement(e), 0),
  });

  const movementRows: Embarquement[] = [...movements];
  while (movementRows.length < 8) {
    movementRows.push({
      id: -100 - movementRows.length,
      navire: "",
      imo: "",
      typeNavire: "",
      jauge: 0,
      armateur: "",
      fonction: "",
      embarquement: "",
      debarquement: "",
      saisiPar: "",
      saisiLe: "",
      statut: "en_attente_validation",
    });
  }

  return (
    <>
      <div className="no-print mb-4 flex items-center justify-between gap-3">
        <Link
          to="/espace/marins/$id"
          params={{ id }}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="size-4" /> Fiche du marin
        </Link>
        <ExportButton
          size="sm"
          variant="outline"
          onExport={() => window.print()}
          doneLabel="Livret prêt"
        >
          Imprimer le livret
        </ExportButton>
      </div>

      <article className="livret-document print-sheet relative mx-auto max-w-[186mm] border bg-white shadow-card">
        <LivretPage page={1} className="flex flex-col items-center">
          <div className="grid h-3 w-full grid-cols-3">
            <div className="bg-[#169b62]" />
            <div className="bg-[#fcd116]" />
            <div className="bg-[#3772b9]" />
          </div>
          <div className="mt-8 flex flex-col items-center px-10 text-center">
            <DrapeauGabonais className="h-[25mm] w-[37mm] border border-slate-200 object-cover" />
            <div className="mt-4">
              <div className="text-sm font-bold uppercase tracking-[0.12em]">
                République Gabonaise
              </div>
              <div className="mt-1 text-xs italic">Union · Travail · Justice</div>
              <div className="mt-2 text-xs font-semibold uppercase">Ministère des Transports</div>
              <div className="text-xs">Direction Générale de la Marine Marchande</div>
              <div className="text-xs">Service de l'Administration des Gens de Mer</div>
            </div>
          </div>

          <div className="mt-12 w-[145mm] border-y-2 border-[#13294b] bg-slate-50 py-6 text-center">
            <div className="text-[13px] font-bold uppercase tracking-[0.18em] text-[#13294b]">
              Livret professionnel maritime
            </div>
            <div className="mt-2 text-xl font-bold uppercase text-[#3a75c4]">
              Seafarer's record book
            </div>
          </div>

          <div className="mt-10 grid w-[145mm] grid-cols-[52mm_1fr] border border-slate-400">
            <div className="flex items-center justify-center border-r border-slate-400 p-3">
              <MarinPhoto m={m} className="aspect-[3/4] w-[42mm] rounded-sm border" />
            </div>
            <div className="grid grid-cols-2">
              <div className="col-span-2 border-b border-slate-400 px-4 py-3">
                <div className="text-[9px] uppercase text-slate-500">Nom / Surname</div>
                <div className="text-lg font-bold">{m.nom}</div>
              </div>
              <div className="border-b border-r border-slate-400 px-4 py-3">
                <div className="text-[9px] uppercase text-slate-500">Prénoms / Given names</div>
                <div className="font-semibold">{m.prenom}</div>
              </div>
              <div className="border-b border-slate-400 px-4 py-3">
                <div className="text-[9px] uppercase text-slate-500">Nationalité / Nationality</div>
                <div className="font-semibold">{m.nationalite}</div>
              </div>
              <div className="col-span-2 px-4 py-3">
                <div className="text-[9px] uppercase text-slate-500">
                  N° du livret / Record book No.
                </div>
                <div className="font-mono text-2xl font-bold text-[#3772b9]">{m.livret}</div>
              </div>
            </div>
          </div>

          <div className="mt-auto mb-12 grid w-[145mm] grid-cols-2 border-t border-slate-400 pt-4 text-xs">
            <div>
              <span className="block text-[9px] uppercase text-slate-500">Date de délivrance</span>
              {formatDate(dateDeliv)}
            </div>
            {url && (
              <div className="flex justify-end">
                <QRCodeSVG value={url} size={74} fgColor="#3772b9" level="L" marginSize={2} />
              </div>
            )}
          </div>
        </LivretPage>

        <LivretPage page={2}>
          <div className="border-b-2 border-[#3772b9] px-7 py-5">
            <h2 className="text-base font-bold uppercase">I. Identification du titulaire</h2>
            <p className="mt-1 text-xs text-slate-500">
              Seafarer's particulars · les informations civiles figurent également sur les pièces
              d'identité.
            </p>
          </div>
          <div className="grid grid-cols-[48mm_1fr] px-7 py-7">
            <div className="pr-5">
              <MarinPhoto m={m} className="aspect-[3/4] w-full rounded-sm border" />
            </div>
            <div className="grid grid-cols-2 border-l border-t border-slate-400 text-sm">
              {[
                ["Nom / Surname", m.nom],
                ["Prénoms / Given names", m.prenom],
                ["Date de naissance / Date of birth", formatDate(m.dateNaissance)],
                ["Lieu de naissance / Place of birth", m.lieuMariage || "—"],
                ["Sexe / Sex", m.sexe || "—"],
                ["Nationalité / Nationality", m.nationalite],
                ["NIP maritime / Maritime ID", m.nip],
                ["N° du livret / Record book No.", m.livret],
                ["Quartier d'inscription", m.quartierInscription || "—"],
                ["Station maritime", stationRef(m.station)?.nom ?? "—"],
                ["Taille / Height", m.taille ? `${m.taille} cm` : "—"],
                ["Poids / Weight", m.poids ? `${m.poids} kg` : "—"],
                ["Couleur des yeux", m.couleurYeux || "—"],
                ["Couleur des cheveux", m.couleurCheveux || "—"],
                ["Signes particuliers", m.signeParticulier || "Aucun"],
                ["Fonction / Position", m.profession],
                ["Domicile / Address", m.quartier || "—"],
                ["Situation matrimoniale", m.situationMatrimoniale || "—"],
              ].map(([label, value]) => (
                <div key={label} className="border-b border-r border-slate-400 px-3 py-2">
                  <div className="text-[8px] uppercase text-slate-500">{label}</div>
                  <div className="mt-0.5 font-semibold">{value}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="mx-7 mt-2 grid grid-cols-2 gap-8 border-t border-slate-400 pt-6">
            <div>
              <div className="text-[9px] uppercase text-slate-500">Signature du titulaire</div>
              {m.signature ? (
                <img
                  src={m.signature}
                  alt="Signature du marin"
                  className="mt-2 h-16 max-w-[180px] object-contain"
                />
              ) : (
                <div className="mt-2 h-16 border-b border-dashed border-slate-400" />
              )}
            </div>
            <div>
              <div className="text-[9px] uppercase text-slate-500">Visa de l'autorité maritime</div>
              <div className="mt-10 border-b border-dashed border-slate-400" />
              <div className="mt-1 text-right text-xs">Nom, signature et cachet</div>
            </div>
          </div>
        </LivretPage>

        <LivretPage page={3}>
          <div className="border-b-2 border-[#3772b9] px-7 py-5">
            <h2 className="text-base font-bold uppercase">
              II. Brevets, diplômes, certificats et attestations
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Certificates and qualifications · toute qualification est rattachée au titre original
              présenté.
            </p>
          </div>
          <div className="px-7 py-5">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-400 px-2 py-2 text-left">Nature du titre</th>
                  <th className="border border-slate-400 px-2 py-2 text-left">N° / Référence</th>
                  <th className="border border-slate-400 px-2 py-2 text-left">
                    Date de délivrance
                  </th>
                  <th className="border border-slate-400 px-2 py-2 text-left">
                    Autorité / établissement
                  </th>
                  <th className="border border-slate-400 px-2 py-2 text-left">Visa DGMM</th>
                </tr>
              </thead>
              <tbody>
                {[
                  "Diplôme / certificat STCW",
                  "Attestation de formation",
                  "Autre qualification maritime",
                  "Autre qualification maritime",
                  "Autre qualification maritime",
                  "Autre qualification maritime",
                ].map((title, i) => (
                  <tr key={i} className="h-[24mm]">
                    <td className="border border-slate-400 px-2 align-top">
                      {i === 0 && m.documents.stcw ? m.documents.stcw : title}
                    </td>
                    <td className="border border-slate-400 px-2 align-top" />
                    <td className="border border-slate-400 px-2 align-top" />
                    <td className="border border-slate-400 px-2 align-top" />
                    <td className="border border-slate-400 px-2 align-top" />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </LivretPage>

        <LivretPage page={4}>
          <div className="border-b-2 border-[#3772b9] px-7 py-5">
            <h2 className="text-base font-bold uppercase">
              III. Engagements et mouvements du marin
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Ship movements · engagements inscrits sur visa de l'autorité maritime.
            </p>
          </div>
          <div className="px-7 py-5">
            <table className="w-full table-fixed border-collapse text-[10px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-400 px-1 py-2">Navire / IMO</th>
                  <th className="border border-slate-400 px-1 py-2">Armateur</th>
                  <th className="border border-slate-400 px-1 py-2">Fonction</th>
                  <th className="border border-slate-400 px-1 py-2">Embarquement</th>
                  <th className="border border-slate-400 px-1 py-2">Débarquement</th>
                  <th className="border border-slate-400 px-1 py-2">Durée</th>
                </tr>
              </thead>
              <tbody>
                {movementRows.map((e) => (
                  <tr key={e.id} className="h-[20mm]">
                    <td className="border border-slate-400 px-1 align-top">
                      {e.navire && (
                        <>
                          <div className="font-semibold">{e.navire}</div>
                          <div>IMO {e.imo}</div>
                        </>
                      )}
                    </td>
                    <td className="border border-slate-400 px-1 align-top">{e.armateur}</td>
                    <td className="border border-slate-400 px-1 align-top">{e.fonction}</td>
                    <td className="border border-slate-400 px-1 align-top">
                      {e.embarquement ? formatDate(e.embarquement) : ""}
                    </td>
                    <td className="border border-slate-400 px-1 align-top">
                      {e.debarquement ? formatDate(e.debarquement) : ""}
                    </td>
                    <td className="border border-slate-400 px-1 align-top">
                      {e.statut === "valide_dgmm" ? `${joursEmbarquement(e)} j` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </LivretPage>

        <LivretPage page={5}>
          <div className="border-b-2 border-[#3772b9] px-7 py-5">
            <h2 className="text-base font-bold uppercase">IV. Aptitude médicale et visites</h2>
            <p className="mt-1 text-xs text-slate-500">
              Medical fitness · certificat établi par un médecin agréé par la DGMM.
            </p>
          </div>
          <div className="px-7 py-7">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-400 px-2 py-2 text-left">Date de l'examen</th>
                  <th className="border border-slate-400 px-2 py-2 text-left">Médecin agréé</th>
                  <th className="border border-slate-400 px-2 py-2 text-left">
                    Décision d'aptitude
                  </th>
                  <th className="border border-slate-400 px-2 py-2 text-left">Restrictions</th>
                  <th className="border border-slate-400 px-2 py-2 text-left">Valable jusqu'au</th>
                  <th className="border border-slate-400 px-2 py-2 text-left">Visa / cachet</th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 6 }).map((_, i) => {
                  const v = i === 0 ? cert : undefined;
                  return (
                    <tr key={i} className="h-[24mm]">
                      <td className="border border-slate-400 px-2 align-top">
                        {v ? formatDate(v.traiteLe) : ""}
                      </td>
                      <td className="border border-slate-400 px-2 align-top">
                        {v?.signataire ?? ""}
                      </td>
                      <td className="border border-slate-400 px-2 align-top">
                        {v
                          ? v.stcw.verdict === "apte"
                            ? "Apte"
                            : v.stcw.verdict === "apte_restrictions"
                              ? "Apte avec restrictions"
                              : "Inapte"
                          : ""}
                      </td>
                      <td className="border border-slate-400 px-2 align-top">
                        {v?.stcw.details ?? ""}
                      </td>
                      <td className="border border-slate-400 px-2 align-top">
                        {v?.stcw.validJusquau ? formatDate(v.stcw.validJusquau) : ""}
                      </td>
                      <td className="border border-slate-400 px-2 align-top" />
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mx-7 mt-8 flex items-end justify-between border-t border-slate-400 pt-5 text-xs">
            <div>
              <div className="text-[9px] uppercase text-slate-500">Délivré à Libreville le</div>
              {formatDate(dateDeliv)}
            </div>
            <div className="w-[70mm] text-right">
              <div className="text-[9px] uppercase text-slate-500">
                Pour le Directeur Général de la Marine Marchande
              </div>
              <div className="mt-8 border-b border-dashed border-slate-400" />
              <div className="mt-1 font-semibold">
                {evt?.auteur ?? "Le Directeur des Gens de Mer"}
              </div>
            </div>
          </div>
        </LivretPage>
      </article>
    </>
  );
}
