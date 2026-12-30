export function MedicalCertificateHeader() {
  return (
    <header className="medical-certificate-header">
      <div className="medical-certificate-heading">
        <div className="medical-certificate-ministry">
          <div>MINISTERE DE TRANSPORT</div>
          <span />
          <div>SECRETARIAT GENERAL</div>
          <span />
          <div>DIRECTION GENERAL DE LA MARINE MARCHANDE</div>
          <span />
          <div>SERVICE DE SANTE DES GENS DE MER</div>
          <span />
        </div>
        <div className="medical-certificate-brand">
          <div className="medical-certificate-flag">
            <img
              src="/drapeau-gabon-sceau-republique.png"
              alt="Drapeau gabonais avec le sceau de la République"
            />
          </div>
          <h1>
            CERTIFICAT MEDICAL MARITIME
            <br />
            /CERTIFICATE FOR SERVICE AT SEA
          </h1>
        </div>
      </div>
      <p className="medical-certificate-legal">
        Ce certificat est conforme aux exigences de la Convention Internationale STCW (1978) de
        l'OMI, telles que modifiées Section A-1/9 et conformément à la Convention du Travail
        Maritime (MLC 2006) de l'OIT, Règlement A.1.2
      </p>
      <p className="medical-certificate-legal medical-certificate-english">
        This certificate complies with the requirements according to the IMO International
        Convention on Standards of Training, Certification and Watchkeeping for Seafarers, 1978
        (STCW), as amended, Section A-I/9 and according to the ILO Maritime Labour Convention (MLC),
        2006, Regulation A.1.2
      </p>
    </header>
  );
}
