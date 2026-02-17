import React from "react";
import { Container, Row, Col } from "react-bootstrap";
import { Link } from "react-router-dom";
import "./policy.css";

const TermsOfService = () => {
  return (
    <section className="policy-page terms-page">
      {/* ============================================
          📌 HEADER
          ============================================ */}
      <div className="policy-header">
        <Container>
          <Row className="align-items-center">
            <Col md="12">
              <h1 className="policy-title">Conditions d'Utilisation</h1>
              <p className="policy-subtitle">
                Ministère de l'Intérieur - Système de Gestion des Urgences Maritimes
              </p>
              <p className="policy-date">Dernière mise à jour : {new Date().toLocaleDateString('fr-FR')}</p>
            </Col>
          </Row>
        </Container>
      </div>

      {/* ============================================
          📝 CONTENT
          ============================================ */}
      <Container className="policy-content">
        <Row>
          <Col lg="10" className="mx-auto">
            {/* Section 1 */}
            <section className="policy-section">
              <h2 className="section-title">1. Acceptation des Conditions</h2>
              <p>
                En accédant et en utilisant le système SeaSOS (Système de Gestion des Urgences Maritimes),
                vous acceptez de respecter l'intégralité de ces Conditions d'Utilisation et de la Politique
                de Confidentialité du Ministère de l'Intérieur.
              </p>
              <p>
                Si vous n'acceptez pas ces conditions, vous ne devez pas utiliser ce système.
              </p>
            </section>

            {/* Section 2 */}
            <section className="policy-section">
              <h2 className="section-title">2. Accès au Système</h2>
              <p>
                L'accès à SeaSOS est réservé aux agents autorisés du Ministère de l'Intérieur. Vous êtes
                responsable de :
              </p>
              <ul className="policy-list">
                <li>Maintenir la confidentialité de vos identifiants de connexion</li>
                <li>Ne pas partager vos mots de passe avec d'autres personnes</li>
                <li>Signaler immédiatement tout accès non autorisé</li>
                <li>Vous déconnecter après chaque utilisation</li>
              </ul>
            </section>

            {/* Section 3 */}
            <section className="policy-section">
              <h2 className="section-title">3. Utilisation Acceptable</h2>
              <p>
                Vous vous engagez à utiliser SeaSOS uniquement à des fins officielles du Ministère de l'Intérieur.
                Est strictement interdit :
              </p>
              <ul className="policy-list">
                <li>L'utilisation à des fins personnelles ou commerciales</li>
                <li>La tentative d'accès non autorisé à d'autres comptes</li>
                <li>La transmission de données confidentielles à des tiers non autorisés</li>
                <li>L'altération ou la suppression non autorisée de données</li>
                <li>L'utilisation de scripts ou d'outils automatisés sans autorisation</li>
                <li>Tout acte de harcèlement ou de discrimination</li>
              </ul>
            </section>

            {/* Section 4 */}
            <section className="policy-section">
              <h2 className="section-title">4. Propriété Intellectuelle</h2>
              <p>
                Tous les contenus, logos, designs et codes du système SeaSOS sont la propriété exclusive
                du Telcotec . Aucune partie ne peut être reproduite, distribuée ou utilisée
                sans autorisation écrite préalable.
              </p>
            </section>

            {/* Section 5 */}
            <section className="policy-section">
              <h2 className="section-title">5. Limitation de Responsabilité</h2>
              <p>
                Telcotec met à disposition ce système SeaSOSv1.00 sans garanties explicites
                ou implicites. Nous ne sommes pas responsables de :
              </p>
              <ul className="policy-list">
                <li>Les interruptions de service ou les erreurs techniques</li>
                <li>La perte de données due à une utilisation incorrecte</li>
                <li>Les dommages causés par une utilisation non autorisée</li>
              </ul>
              <p>
                Cependant, nous nous efforçons de maintenir le système disponible et sûr en permanence.
              </p>
            </section>


            <section className="policy-section">
              <h2 className="section-title">6. Sécurité de l'Information</h2>
              <p>
                Vous êtes responsable de protéger les informations auxquelles vous accédez. Vous devez :
              </p>
              <ul className="policy-list">
                <li>Suivre les protocoles de sécurité établis par le Ministère</li>
                <li>Ne pas copier ni partager les données confidentielles</li>
                <li>Signaler les incidents de sécurité immédiatement</li>
              </ul>
            </section>

            <section className="policy-section">
              <h2 className="section-title">7. Conformité Légale</h2>
              <p>
                L'utilisation de SeaSOS doit être conforme à toutes les lois et réglementations tunisiennes,
                notamment :
              </p>
              <ul className="policy-list">
                <li>Le Code de Protection des Données Personnelles</li>
                <li>Les lois sur la sécurité publique</li>
                <li>Les protocoles du Ministère de l'Intérieur</li>
              </ul>
            </section>


            {/* Section 10 */}
            <section className="policy-section">
              <h2 className="section-title">8. Modifications des Conditions</h2>
              <p>
                Telcotec se réserve le droit de modifier ces Conditions d'Utilisation
                à tout moment. Les modifications seront notifiées aux utilisateurs.
              </p>
            </section>

            {/* Section 11 */}
            <section className="policy-section">
              <h2 className="section-title">9. Droit Applicable</h2>
              <p>
                Ces Conditions d'Utilisation sont régies par les lois de la République Tunisienne.
                Tout litige découlant de l'utilisation de SeaSOS sera résolu selon la juridiction compétente
                en Tunisie.
              </p>
            </section>

            {/* Section 12 */}
            <section className="policy-section">
              <h2 className="section-title">10. Contact</h2>
              <p>
                Pour toute question concernant ces Conditions d'Utilisation, veuillez contacter :
              </p>
              <div className="contact-box">
                <p>
                  <strong>Ministère de l'Intérieur</strong><br />
                  Service Juridique<br />
                  Email : <a href="mailto:legal@gouvernement.tn">legal@gouvernement.tn</a><br />
                  Téléphone : +216 71 XXX XXX
                </p>
              </div>
            </section>

            {/* Back to Home */}
            <div className="policy-footer-link">
              <Link to="/" className="back-link">
                ← Retour à l'accueil
              </Link>
            </div>
          </Col>
        </Row>
      </Container>
    </section>
  );
};

export default TermsOfService;