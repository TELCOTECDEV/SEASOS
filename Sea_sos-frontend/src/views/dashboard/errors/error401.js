import React from "react";
import { Container, Row, Col } from "react-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import { FaHome, FaLock, FaSignInAlt } from "react-icons/fa";
import "./error.css";

const Error401 = () => {
  const navigate = useNavigate();

  return (
    <div className="error-page error-401">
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
            fill="url(#gradient401)"
          />
          <defs>
            <linearGradient
              id="gradient401"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="0%"
            >
              <stop offset="0%" stopColor="#ffc107" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#ff9800" stopOpacity="0.2" />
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
                🔐 ERROR CODE
                ============================================ */}
            <div className="error-code-wrapper error-401-code">
              <div className="error-code">401</div>
              <div className="error-icon-lock">
                <FaLock size={40} />
              </div>
            </div>

            {/* ============================================
                📌 TEXTE PRINCIPAL
                ============================================ */}
            <h1 className="error-title error-401-title">
              Accès Non Autorisé
            </h1>

            <p className="error-subtitle">
              Vous n'êtes pas autorisé à accéder à cette ressource. Veuillez
              vous connecter avec les bonnes identifiants.
            </p>

            {/* ============================================
                ℹ️ INFO BOX
                ============================================ */}
            <div className="error-info-box error-info-security">
              <div className="info-icon">
                <FaLock size={24} />
              </div>
              <p className="info-text">
                Authentification requise pour continuer
              </p>
            </div>

            {/* ============================================
                🔘 BOUTONS D'ACTION
                ============================================ */}
            <div className="error-actions">
              <Link to="/auth/sign-in" className="btn btn-primary-gov">
                <FaSignInAlt size={16} />
                <span>Se Connecter</span>
              </Link>
              <button
                className="btn btn-secondary-gov"
                onClick={() => navigate(-1)}
              >
                <FaHome size={16} />
                <span>Retour</span>
              </button>
            </div>

            {/* ============================================
                ⚠️ SÉCURITÉ INFO
                ============================================ */}
            <div className="error-security-notice">
              <p>
                <strong>🔒 Accès Sécurisé</strong>
              </p>
              <p>
                Cette page est protégée par le Ministère de l'Intérieur. Seuls
                les agents autorisés peuvent y accéder.
              </p>
            </div>

            {/* ============================================
                📞 SUPPORT
                ============================================ */}
            <div className="error-support">
              <p>
                Problème d'authentification ?{" "}
                <a href="mailto:support@gouvernement.tn">
                  Contacter le support
                </a>
              </p>
            </div>
          </Col>
        </Row>
      </Container>

      {/* ============================================
          🌊 DÉCORATION
          ============================================ */}
      <div className="error-decoration error-decoration-401">
        <div className="decoration-circle circle-1"></div>
        <div className="decoration-circle circle-2"></div>
      </div>
    </div>
  );
};

export default Error401;