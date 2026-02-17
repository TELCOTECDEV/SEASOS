import React, { useState } from "react";
import { Row, Col, Form, Button, Alert } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import { FaLock, FaUser, FaExclamationTriangle } from "react-icons/fa";
import Card from "../../../components/Card";
import { signIn } from "../../../services/user";
import Logo from "../../../components/partials/components/logo";
import { errorAlert, success } from "../../../services/alerts";
import { useDispatch } from "react-redux";
import { setAuthState } from "../../../store/authSlice";
import "./signin.css";
import { Link } from "react-router-dom";
const SignIn = () => {
  // ============================================
  // 🔐 STATE MANAGEMENT
  // ============================================
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");

  const dispatch = useDispatch();
  const navigate = useNavigate();

  // ============================================
  // ✅ VALIDATION
  // ============================================
  const validateForm = () => {
    const newErrors = {};

    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Please enter a valid email";
    }

    if (!formData.password) {
      newErrors.password = "Password is required";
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

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }

    if (serverError) {
      setServerError("");
    }
  };

  // ============================================
  // 🔐 HANDLE SUBMIT
  // ============================================
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    setServerError("");

    try {
      const data = await signIn(formData.email, formData.password);

      success(data.message || "Connexion réussie");

      // ✅ Update Redux store
      dispatch(
        setAuthState({
          isAuthenticated: true,
          fullname: data.fullname,
          role: data.role,
          authChecked: true,
        })
      );

      navigate("/dashboard");
    } catch (error) {
      console.error("Login failed", error);
      const errorMessage =
        error.message || "Connexion échouée. Vérifiez vos identifiants.";
      setServerError(errorMessage);
      errorAlert(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="signin-government">
      <Row className="m-0 vh-100">
        {/* ============================================
            📝 LEFT SIDE - FORM (Gouvernemental)
            ============================================ */}
        <Col md="6" className="signin-form-section">
          <div className="signin-form-wrapper">
            {/* Header */}
            <div className="signin-header">
              <div className="ministry-logo">
                <Logo />
              </div>
              <h1 className="ministry-title">SeaSOS</h1>
              <p className="ministry-subtitle">
                Système de Gestion des Urgences Maritimes
              </p>
              <div className="header-divider"></div>
            </div>

            {/* Card */}
            <Card className="signin-card-gov">
              <Card.Body>
                <h2 className="signin-form-title">Accès Sécurisé</h2>

                {/* ✅ Server Error Alert */}
                {serverError && (
                  <Alert
                    variant="danger"
                    className="signin-alert"
                    onClose={() => setServerError("")}
                    dismissible
                  >
                    <FaExclamationTriangle className="me-2" />
                    {serverError}
                  </Alert>
                )}

                {/* ============================================
                    📋 FORM
                    ============================================ */}
                <Form onSubmit={handleSubmit} noValidate className="signin-form">
                  {/* Email Field */}
                  <Form.Group className="form-group-gov mb-3">
                    <Form.Label htmlFor="email" className="form-label-gov">
                      Adresse Email
                    </Form.Label>
                    <div className="input-wrapper">
                      <span className="input-icon">
                        <FaUser size={18} />
                      </span>
                      <Form.Control
                        type="email"
                        id="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        placeholder="exemple@gouvernement.tn"
                        className={`form-control-gov ${
                          errors.email ? "is-invalid" : ""
                        }`}
                        disabled={isLoading}
                        autoComplete="email"
                      />
                    </div>
                    {errors.email && (
                      <Form.Text className="error-text">
                        {errors.email}
                      </Form.Text>
                    )}
                  </Form.Group>

                  {/* Password Field */}
                  <Form.Group className="form-group-gov mb-4">
                    <Form.Label htmlFor="password" className="form-label-gov">
                      Mot de Passe
                    </Form.Label>
                    <div className="input-wrapper">
                      <span className="input-icon">
                        <FaLock size={18} />
                      </span>
                      <Form.Control
                        type="password"
                        id="password"
                        name="password"
                        value={formData.password}
                        onChange={handleInputChange}
                        placeholder="••••••••••••"
                        className={`form-control-gov ${
                          errors.password ? "is-invalid" : ""
                        }`}
                        disabled={isLoading}
                        autoComplete="current-password"
                      />
                    </div>
                    {errors.password && (
                      <Form.Text className="error-text">
                        {errors.password}
                      </Form.Text>
                    )}
                  </Form.Group>

                  {/* Submit Button */}
                  <Button
                    type="submit"
                    className="btn-signin-gov w-100 mb-3"
                    disabled={isLoading}
                  >
                    {isLoading ? "Connexion en cours..." : "Se Connecter"}
                  </Button>
                </Form>

                {/* ============================================
                    📌 SECURITY & SUPPORT
                    ============================================ */}
                <div className="signin-footer">
                  <p className="security-notice">
                    🔒 Accès réservé aux agents autorisés du ministère
                  </p>
                  <p className="support-text">
                    Problème de connexion ?{" "}
                       <Link to="/contact">Contactez le support</Link>
                  </p>
                </div>
              </Card.Body>
            </Card>
          </div>
        </Col>

        {/* ============================================
            🎖️ RIGHT SIDE - GOUVERNEMENT SEAL
            ============================================ */}
        <Col md="6" className="signin-seal-section d-none d-md-flex">
          <div className="seal-wrapper">
            {/* Seal Background */}
            <div className="seal-background"></div>

            {/* Content */}
            <div className="seal-content">
              <div className="seal-emblem">🇹🇳</div>
              <h2 className="seal-title">République Tunisienne</h2>
              <p className="seal-subtitle">Ministère de l'Intérieur</p>

              <div className="seal-info">
                <p>
                  <strong>Système d'Information Maritime</strong>
                </p>
                <p className="seal-description">
                  Plateforme de gestion et de coordination des urgences maritimes
                </p>
              </div>

              {/* Security Badge */}
              <div className="security-badge">
                <div className="badge-icon">🔐</div>
                <p>Accès Sécurisé</p>
              </div>

              {/* Footer Info */}
              <div className="seal-footer">
                <p className="version-info">SeaSOS v1.0</p>
                <p className="copyright">
                  © 2026 Ministère de l'Intérieur
                </p>
              </div>
            </div>
          </div>
        </Col>
      </Row>
    </section>
  );
};

export default SignIn;