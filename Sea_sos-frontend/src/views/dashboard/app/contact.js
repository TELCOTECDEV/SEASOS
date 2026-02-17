import React, { useState } from "react";
import { Container, Row, Col, Form, Button, Alert, Spinner } from "react-bootstrap";
import { FaPhone, FaEnvelope, FaMapMarkerAlt, FaClock, FaPaperPlane } from "react-icons/fa";
import "./contact.css";
import axios from "axios";
import globalConfig from "services/config";
const Contact = () => {
  // ============================================
  //  STATE MANAGEMENT
  // ============================================
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });

  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // ============================================
  // ✅ VALIDATION
  // ============================================
  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Le nom est requis";
    } else if (formData.name.length < 3) {
      newErrors.name = "Le nom doit contenir au moins 3 caractères";
    }

    if (!formData.email.trim()) {
      newErrors.email = "L'email est requis";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Entrez un email valide";
    }

    if (!formData.phone.trim()) {
      newErrors.phone = "Le téléphone est requis";
    } else if (!/^[0-9]{8,15}$/.test(formData.phone.replace(/[+\s-]/g, ""))) {
      newErrors.phone = "Le téléphone doit contenir 8 à 15 chiffres";
    }

    if (!formData.subject.trim()) {
      newErrors.subject = "Le sujet est requis";
    } else if (formData.subject.length < 5) {
      newErrors.subject = "Le sujet doit contenir au moins 5 caractères";
    }

    if (!formData.message.trim()) {
      newErrors.message = "Le message est requis";
    } else if (formData.message.length < 10) {
      newErrors.message = "Le message doit contenir au moins 10 caractères";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ============================================
  // 📝 HANDLE INPUT CHANGE
  // ============================================
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Supprimer l'erreur si l'utilisateur corrige le champ
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  // ============================================
  // 📤 SUBMIT FORM
  // ============================================
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    setSuccessMessage("");
    setErrorMessage("");

    try {
      const response = await axios.post(`${globalConfig.BACKEND_URL}/api/contact`, formData);

      if (response.data.success) {
        setSuccessMessage(response.data.message);

        // 🎉 Reset le formulaire
        setFormData({
          name: "",
          email: "",
          phone: "",
          subject: "",
          message: "",
        });

        // Scroll vers le message de succès
        window.scrollTo({ top: 0, behavior: "smooth" });

        // Masquer le message après 5 secondes
        setTimeout(() => {
          setSuccessMessage("");
        }, 5000);
      } else {
        setErrorMessage(response.data.message || "Erreur lors de l'envoi");
      }
    } catch (error) {
      console.error("Erreur:", error);
      setErrorMessage(
        error.response?.data?.message ||
          "Une erreur est survenue. Veuillez réessayer."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="contact-page">
      {/* ============================================
          📌 HEADER
          ============================================ */}
      <div className="contact-header">
        <Container>
          <Row className="align-items-center">
            <Col md="12">
              <h1 className="contact-title">Contactez le Support</h1>
              <p className="contact-subtitle">
                Nous sommes disponibles pour répondre à vos questions
              </p>
            </Col>
          </Row>
        </Container>
      </div>

      {/* ============================================
          📝 CONTENT
          ============================================ */}
      <Container className="contact-container">
        <Row className="align-items-center">
          {/* ============================================
              📞 CONTACT INFO (Gauche)
              ============================================ */}
          <Col lg="4" md="5" sm="12" className="contact-info-section">
            <div className="contact-info-wrapper">
              {/* 📞 TÉLÉPHONE */}
              <div className="contact-info-box">
                <div className="info-icon phone-icon">
                  <FaPhone size={24} />
                </div>
                <h3 className="info-title">Téléphone</h3>
                <p className="info-text">
                  <a href="tel:+21698765432">+216 98 125 409</a>
                </p>
                <p className="info-description">Lun-Ven 8h-18h</p>
              </div>

              {/* 📧 EMAIL */}
              <div className="contact-info-box">
                <div className="info-icon email-icon">
                  <FaEnvelope size={24} />
                </div>
                <h3 className="info-title">Email</h3>
                <p className="info-text">
                  <a href="mailto:support.dev@telcoltec.tn">
                    support.dev@telcoltec.tn
                  </a>
                </p>
                <p className="info-description">Réponse en 24h</p>
              </div>

              {/* 📍 ADRESSE */}
              <div className="contact-info-box">
                <div className="info-icon location-icon">
                  <FaMapMarkerAlt size={24} />
                </div>
                <h3 className="info-title">Adresse</h3>
                <p className="info-text">
                  TechnoPark El Ghazala
                </p>
                <p className="info-description">
                  Ariana , République Tunisienne
                </p>
              </div>

              {/* ⏰ HORAIRES */}
              <div className="contact-info-box">
                <div className="info-icon hours-icon">
                  <FaClock size={24} />
                </div>
                <h3 className="info-title">Horaires</h3>
                <p className="info-text">8h00 - 17h00</p>
                <p className="info-description">Lundi - Vendredi</p>
              </div>
            </div>
          </Col>

       
          <Col lg="8" md="7" sm="12" className="contact-form-section">
            {/* ✅ Success Message */}
            {successMessage && (
              <Alert
                variant="success"
                className="contact-alert success-alert"
                dismissible
                onClose={() => setSuccessMessage("")}
              >
                <FaPaperPlane className="alert-icon" />
                {successMessage}
              </Alert>
            )}

            {/* ❌ Error Message */}
            {errorMessage && (
              <Alert
                variant="danger"
                className="contact-alert error-alert"
                dismissible
                onClose={() => setErrorMessage("")}
              >
                {errorMessage}
              </Alert>
            )}

            {/* FORM */}
            <Form onSubmit={handleSubmit} className="contact-form" noValidate>
              {/* Nom */}
              <Form.Group className="form-group-contact mb-3">
                <Form.Label className="form-label-contact">
                  Nom Complet
                </Form.Label>
                <Form.Control
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Votre nom complet"
                  className={`form-control-contact ${
                    errors.name ? "is-invalid" : ""
                  }`}
                  disabled={isLoading}
                />
                {errors.name && (
                  <Form.Text className="error-text">{errors.name}</Form.Text>
                )}
              </Form.Group>

              {/* Email */}
              <Form.Group className="form-group-contact mb-3">
                <Form.Label className="form-label-contact">Email</Form.Label>
                <Form.Control
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="votre@email.com"
                  className={`form-control-contact ${
                    errors.email ? "is-invalid" : ""
                  }`}
                  disabled={isLoading}
                />
                {errors.email && (
                  <Form.Text className="error-text">{errors.email}</Form.Text>
                )}
              </Form.Group>

              {/* Téléphone */}
              <Form.Group className="form-group-contact mb-3">
                <Form.Label className="form-label-contact">
                  Téléphone
                </Form.Label>
                <Form.Control
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  placeholder="+216 XX XXX XXX"
                  className={`form-control-contact ${
                    errors.phone ? "is-invalid" : ""
                  }`}
                  disabled={isLoading}
                />
                {errors.phone && (
                  <Form.Text className="error-text">{errors.phone}</Form.Text>
                )}
              </Form.Group>

              {/* Sujet */}
              <Form.Group className="form-group-contact mb-3">
                <Form.Label className="form-label-contact">Sujet</Form.Label>
                <Form.Select
                  name="subject"
                  value={formData.subject}
                  onChange={handleInputChange}
                  className={`form-control-contact ${
                    errors.subject ? "is-invalid" : ""
                  }`}
                  disabled={isLoading}
                >
                  <option value="">-- Sélectionnez un sujet --</option>
                  <option value="Rapport technique">Rapport technique</option>
                  <option value="Question générale">Question générale</option>
                  <option value="Problème d'accès">Problème d'accès</option>
                  <option value="Suggestion">Suggestion</option>
                  <option value="Autre">Autre</option>
                </Form.Select>
                {errors.subject && (
                  <Form.Text className="error-text">{errors.subject}</Form.Text>
                )}
              </Form.Group>

              {/* Message */}
              <Form.Group className="form-group-contact mb-4">
                <Form.Label className="form-label-contact">Message</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={5}
                  name="message"
                  value={formData.message}
                  onChange={handleInputChange}
                  placeholder="Décrivez votre problème ou votre demande en détail..."
                  className={`form-control-contact ${
                    errors.message ? "is-invalid" : ""
                  }`}
                  disabled={isLoading}
                />
                <Form.Text className="char-count">
                  {formData.message.length}/500 caractères
                </Form.Text>
                {errors.message && (
                  <Form.Text className="error-text">{errors.message}</Form.Text>
                )}
              </Form.Group>

              {/* Submit Button */}
              <Button
                type="submit"
                className="btn-submit-contact w-100"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Spinner
                      as="span"
                      animation="border"
                      size="sm"
                      role="status"
                      aria-hidden="true"
                      className="me-2"
                    />
                    Envoi en cours...
                  </>
                ) : (
                  <>
                    <FaPaperPlane className="me-2" />
                    Envoyer le Message
                  </>
                )}
              </Button>

              {/* Info Footer */}
              <p className="form-footer-text">
                Nous répondons généralement sous 24 heures. Merci de votre patience !
              </p>
            </Form>
          </Col>
        </Row>
      </Container>

      {/* ============================================
          ℹ️ FAQ RAPIDE
          ============================================ */}
      <section className="contact-faq">
        <Container>
          <h2 className="faq-title">Questions Fréquentes</h2>
          <Row>
            <Col md="6" className="faq-item">
              <h4 className="faq-question">Quel est le temps de réponse ?</h4>
              <p className="faq-answer">
                Notre équipe répond généralement sous 24 heures, du lundi au vendredi.
              </p>
            </Col>
            <Col md="6" className="faq-item">
              <h4 className="faq-question">Puis-je appeler le support ?</h4>
              <p className="faq-answer">
                Oui, nos agents sont disponibles par téléphone de 8h à 17h, lundi à vendredi.
              </p>
            </Col>
          </Row>
        </Container>
      </section>
    </section>
  );
};

export default Contact;
