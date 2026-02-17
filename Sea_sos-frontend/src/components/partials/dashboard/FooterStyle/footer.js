import React from "react";
import { Link } from "react-router-dom";
import { FaLinkedin, FaShieldAlt } from "react-icons/fa";
import "./footer.css";

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="footer-body">
        <div className="left-panel">
          <h6 className="footer-title">Informations</h6>
          <ul className="footer-links">
            <li>
              <Link to="/contact">Contactez le support</Link>
            </li>
            <li>
              <Link to="/terms">Conditions d'utilisation</Link>
            </li>
          </ul>
        </div>

        <div className="center-panel">
          <div className="footer-logo">
            <h3 className="logo-text">SeaSOS</h3>
            <p className="logo-tagline">Systeme de gestion des urgences maritimes</p>
            <div className="footer-status">
              <FaShieldAlt size={13} />
              <span>Plateforme operationnelle securisee</span>
            </div>
          </div>
        </div>

        <div className="right-panel">
          <div className="social-icons">
            <a
              href="https://www.linkedin.com/in/chahir-sghaier/"
              target="_blank"
              rel="noopener noreferrer"
              className="social-link"
              title="LinkedIn"
            >
              <FaLinkedin size={18} />
            </a>
          </div>

          <div className="copyright">
            <p>
              © {currentYear} <span className="brand-name">SeaSOS</span>. Tous droits reserves.
            </p>
            <p className="author">Ministere de l'Interieur</p>
          </div>
        </div>
      </div>

      <div className="footer-wave" />
    </footer>
  );
};

export default Footer;
