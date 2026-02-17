import React from "react";
import { Container, Row, Col } from "react-bootstrap";
import { Link } from "react-router-dom";
import { FaHome, FaArrowLeft, FaExclamationTriangle } from "react-icons/fa";
import "./error.css";

const Error500 = () => {
  return (
    <div className="error-page error-500">
      {/* ============================================
          🎨 BACKGROUND
          ============================================ */}
      <div className="error-background">
        <svg
          className="error-waves"
          viewBox="0 0 1200 120"
          preserveAspectRatio="none"
        >
          <path
            d="M0,50 Q300,10 600,50 T1200,50 L1200,0 L0,0 Z"
            fill="url(#gradient500)"
          />
          <defs>
            <linearGradient
              id="gradient500"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="0%"
            >
              <stop offset="0%" stopColor="#dc3545" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#ff6b6b" stopOpacity="0.2" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* ============================================
          📝 CONTENU
          ============================================ */}
      <Container className="error-container">
        <Row className="align-items-center justify-content-center min-vh-100">
          <Col lg="8" md="10" sm="12" className="text-center">
            {/* ============================================
                🔴 ERROR CODE
                ============================================ */}
            <div className="error-code-wrapper error-500-code">
              <div className="error-code">500</div>
              <div className="error-icon-large">
                <FaExclamationTriangle size={48} />
              </div>
            </div>

            {/* ============================================
                📌 TEXTE PRINCIPAL
                ============================================ */}
            <h1 className="error-title error-500-title">
              Erreur Serveur
            </h1>

            <p className="error-subtitle">
              Une erreur critique s'est produite. Nos équipes ont été notifiées
              et travaillent à la résolution du problème.
            </p>

            {/* ============================================
                ℹ️ INFO BOX
                ============================================ */}
            <div className="error-info-box error-info-warning">
              <div className="info-icon">
                <FaExclamationTriangle size={24} />
              </div>
              <p className="info-text">
                Veuillez réessayer dans quelques instants
              </p>
            </div>

            {/* ============================================
                🔘 BOUTONS D'ACTION
                ============================================ */}
            <div className="error-actions">
              <Link to="/" className="btn btn-primary-gov">
                <FaHome size={16} />
                <span>Accueil</span>
              </Link>
              <button
                className="btn btn-secondary-gov"
                onClick={() => window.location.reload()}
              >
                <FaArrowLeft size={16} />
                <span>Réessayer</span>
              </button>
            </div>

            {/* ============================================
                📞 SUPPORT
                ============================================ */}
            <div className="error-support error-support-urgent">
              <p>
                Erreur persistante ?{" "}
                <a href="mailto:support@gouvernement.tn">
                  Signaler le problème
                </a>
              </p>
              <p className="error-reference">
                Référence : {Math.random().toString(36).substr(2, 9).toUpperCase()}
              </p>
            </div>
          </Col>
        </Row>
      </Container>

      {/* ============================================
          🌊 DÉCORATION
          ============================================ */}
      <div className="error-decoration error-decoration-500">
        <div className="decoration-circle circle-1"></div>
        <div className="decoration-circle circle-2"></div>
      </div>
    </div>
  );
};

export default Error500;
