import React from "react";
import { Container, Row, Col } from "react-bootstrap";
import { Link } from "react-router-dom";
import { FaHome, FaArrowLeft, FaMap } from "react-icons/fa";
import "./error.css";

const Error404 = () => {
  return (
    <div className="error-page error-404">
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
            fill="url(#gradient404)"
          />
          <defs>
            <linearGradient
              id="gradient404"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="0%"
            >
              <stop offset="0%" stopColor="#001a33" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#003d66" stopOpacity="0.3" />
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
            <div className="error-code-wrapper">
              <div className="error-code">404</div>
            </div>

            {/* ============================================
                📌 TEXTE PRINCIPAL
                ============================================ */}
            <h1 className="error-title">Page Non Trouvée</h1>

            <p className="error-subtitle">
              La page que vous recherchez n'existe pas ou a été supprimée.
            </p>

            {/* ============================================
                ℹ️ INFO BOX
                ============================================ */}
            <div className="error-info-box">
              <div className="info-icon">
                <FaMap size={24} />
              </div>
              <p className="info-text">
                Vérifiez l'URL ou retournez à la page d'accueil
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
                onClick={() => window.history.back()}
              >
                <FaArrowLeft size={16} />
                <span>Retour</span>
              </button>
            </div>

            {/* ============================================
                📞 SUPPORT
                ============================================ */}
            <div className="error-support">
              <p>
                Besoin d'aide ?{" "}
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
      <div className="error-decoration">
        <div className="decoration-circle circle-1"></div>
        <div className="decoration-circle circle-2"></div>
      </div>
    </div>
  );
};

export default Error404;
