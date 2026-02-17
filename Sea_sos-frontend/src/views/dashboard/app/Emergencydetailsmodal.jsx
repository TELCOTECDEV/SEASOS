import React, { useState, useEffect, useCallback } from "react";
import {
  Modal,
  Button,
  Card,
  Badge,
  Spinner,
  Alert,
} from "react-bootstrap";
import axios from "axios";
import globalConfig from "../../../services/config";

// ✅ Styles inline pour éviter les problèmes d'import
const styles = {
  card: {
    border: "none",
    borderRadius: "12px",
    boxShadow: "0 4px 12px rgba(0, 51, 102, 0.15)",
    overflow: "hidden",
    marginBottom: "1.5rem",
    transition: "all 0.3s ease"
  },
  cardHeader: {
    background: "linear-gradient(135deg, #0066cc 0%, #008B8B 100%)",
    borderBottom: "3px solid #003d7a",
    padding: "1.5rem",
    color: "white"
  },
  cardBody: {
    padding: "1.5rem",
    backgroundColor: "white"
  },
  infoRow: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "1.5rem",
    marginBottom: "1rem"
  },
  infoItem: {
    borderLeft: "4px solid #0066cc",
    paddingLeft: "1rem"
  },
  infoLabel: {
    fontWeight: "700",
    color: "#666666",
    fontSize: "0.9rem",
    textTransform: "uppercase",
    letterSpacing: "0.3px"
  },
  infoValue: {
    color: "#1a1a1a",
    fontSize: "1.1rem",
    marginTop: "0.25rem",
    fontWeight: "500"
  },
  attachmentItem: {
    border: "2px solid #ddd",
    borderRadius: "8px",
    padding: "1.5rem",
    marginBottom: "1rem",
    backgroundColor: "white",
    transition: "all 0.3s ease"
  },
  attachmentPreview: {
    width: "100%",
    maxWidth: "100%",
    height: "auto",
    maxHeight: "300px",
    borderRadius: "8px",
    marginBottom: "1rem",
    objectFit: "contain",
    border: "1px solid #ddd"
  },
  attachmentInfo: {
    backgroundColor: "#f5f8fb",
    padding: "1rem",
    borderRadius: "6px",
    marginBottom: "1rem"
  },
  attachmentFilename: {
    fontWeight: "700",
    color: "#0066cc",
    fontSize: "1.1rem",
    marginBottom: "0.5rem"
  },
  attachmentMeta: {
    color: "#666666",
    fontSize: "0.85rem",
    marginTop: "0.25rem"
  },
  btnGroup: {
    display: "flex",
    gap: "0.5rem",
    flexWrap: "wrap"
  },
  modalHeader: {
    background: "linear-gradient(135deg, #0066cc 0%, #003d7a 100%)",
    color: "white",
    border: "none",
    padding: "1.5rem"
  },
  modalBody: {
    padding: "1.5rem",
    backgroundColor: "#f5f8fb"
  },
  alertInfo: {
    border: "none",
    borderRadius: "8px",
    borderLeft: "4px solid #0066cc",
    backgroundColor: "rgba(0, 102, 204, 0.1)",
    color: "#0066cc"
  }
};

export default function EmergencyDetailsModal({ urgenceId, show, onHide }) {
  const [urgence, setUrgence] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [deleting, setDeleting] = useState(null);

  // ✅ Récupérer l'urgence avec ses fichiers
  const fetchEmergencyDetails = useCallback(async () => {
    setLoading(true);
    setError(null);
    setUrgence(null);

    try {
      console.log('🔍 Récupération urgence:', urgenceId);
      
      const res = await axios.get(
        `${globalConfig.BACKEND_URL}/api/urgences/${urgenceId}`
      );

      console.log('✅ Réponse reçue:', res.data);

      if (res.data?.urgence) {
        setUrgence(res.data.urgence);
      } else {
        setError("Données d'urgence invalides");
      }
    } catch (err) {
      console.error("❌ Erreur récupération urgence:", err);
      setError(err.response?.data?.error || "Erreur lors du chargement");
    } finally {
      setLoading(false);
    }
  }, [urgenceId]);

  useEffect(() => {
    if (show && urgenceId) {
      fetchEmergencyDetails();
    }
  }, [show, urgenceId, fetchEmergencyDetails]);

  // ✅ Supprimer un fichier attaché
  const handleRemoveAttachment = async (fileId) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer ce fichier ?")) {
      return;
    }

    setDeleting(fileId);

    try {
      const res = await axios.delete(
        `${globalConfig.BACKEND_URL}/api/urgences/${urgenceId}/attachments/${fileId}`
      );

      if (res.data?.urgence) {
        setUrgence(res.data.urgence);
      }
    } catch (err) {
      console.error("Erreur suppression fichier:", err);
      alert("Erreur lors de la suppression du fichier");
    } finally {
      setDeleting(null);
    }
  };

  // ✅ Télécharger un fichier
  const handleDownloadFile = (filePath, fileName) => {
    if (!filePath) {
      alert("Chemin du fichier invalide");
      return;
    }
    window.open(`${globalConfig.BACKEND_URL}${filePath}`, "_blank");
  };

  // ✅ Obtenir un badge pour le type de fichier
  const getFileTypeIcon = (fileType) => {
    const icons = {
      image: "🖼️",
      video: "🎥",
      pdf: "📄",
      document: "📋"
    };
    return icons[fileType] || "📎";
  };

  // ✅ Formater la taille du fichier
  const formatFileSize = (bytes) => {
    if (!bytes || bytes <= 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return (bytes / Math.pow(k, i)).toFixed(2) + " " + sizes[i];
  };

  // ✅ Render avec protection complète contre null
  const renderContent = () => {
    try {
      if (loading) {
        return (
          <div className="text-center py-5">
            <Spinner animation="border" />
            <p className="mt-2">Chargement...</p>
          </div>
        );
      }

      if (error) {
        return <Alert variant="danger">{error}</Alert>;
      }

      if (!urgence) {
        return <Alert variant="warning">Urgence non trouvée</Alert>;
      }

      // ✅ Ici urgence est CERTAIN d'exister
      return (
        <>
          {/* ✅ Infos principales */}
          <Card style={styles.card}>
            <Card.Header style={styles.cardHeader}>
              <h5 className="mb-0">ℹ️ Informations principales</h5>
            </Card.Header>
            <Card.Body style={styles.cardBody}>
              <div style={styles.infoRow}>
                <div style={styles.infoItem}>
                  <div style={styles.infoLabel}>Type d'urgence</div>
                  <div style={styles.infoValue}>
                    <Badge 
                      bg={
                        urgence.type === "RESCUE" ? "danger" :
                        urgence.type === "MEDICAL" ? "warning" :
                        urgence.type === "FIRE" ? "danger" :
                        "secondary"
                      }
                    >
                      {urgence.type || "N/A"}
                    </Badge>
                  </div>
                </div>
                <div style={styles.infoItem}>
                  <div style={styles.infoLabel}>Statut</div>
                  <div style={styles.infoValue}>
                    <Badge
                      bg={
                        urgence.status === "COMPLETED"
                          ? "success"
                          : urgence.status === "IN_PROGRESS"
                          ? "warning"
                          : "danger"
                      }
                    >
                      {urgence.status || "N/A"}
                    </Badge>
                  </div>
                </div>
              </div>

              <div style={styles.infoRow}>
                <div style={styles.infoItem}>
                  <div style={styles.infoLabel}>Téléphone</div>
                  <div style={styles.infoValue}>{urgence.num_tel || "N/A"}</div>
                </div>
                <div style={styles.infoItem}>
                  <div style={styles.infoLabel}>Zone</div>
                  <div style={styles.infoValue}>{urgence.zone || "N/A"}</div>
                </div>
              </div>

              <div style={styles.infoRow}>
                <div style={styles.infoItem}>
                  <div style={styles.infoLabel}>Date</div>
                  <div style={styles.infoValue}>
                    {urgence.createdAt
                      ? new Date(urgence.createdAt).toLocaleString()
                      : "N/A"}
                  </div>
                </div>
                <div style={styles.infoItem}>
                  <div style={styles.infoLabel}>Position GPS</div>
                  <div style={styles.infoValue}>
                    {urgence.position
                      ? `${(urgence.position.latitude || 0).toFixed(4)}°, ${(urgence.position.longitude || 0).toFixed(4)}°`
                      : "N/A"}
                  </div>
                </div>
              </div>
            </Card.Body>
          </Card>

          {/* ✅ Infos optionnelles */}
          {(urgence.boatSize || urgence.numberOfPeople || urgence.description) && (
            <Card style={styles.card}>
              <Card.Header style={styles.cardHeader}>
                <h5 className="mb-0">⛵ Informations supplémentaires</h5>
              </Card.Header>
              <Card.Body style={styles.cardBody}>
                {urgence.boatSize && (
                  <div style={styles.infoItem}>
                    <div style={styles.infoLabel}>Taille du bateau</div>
                    <div style={styles.infoValue}>{urgence.boatSize} m</div>
                  </div>
                )}
                {urgence.numberOfPeople && (
                  <div style={styles.infoItem}>
                    <div style={styles.infoLabel}>Nombre de personnes</div>
                    <div style={styles.infoValue}>{urgence.numberOfPeople}</div>
                  </div>
                )}
                {urgence.description && (
                  <div style={styles.infoItem}>
                    <div style={styles.infoLabel}>Description</div>
                    <div style={styles.infoValue}>{urgence.description}</div>
                  </div>
                )}
              </Card.Body>
            </Card>
          )}

          {/* ✅ Fichiers attachés */}
          {Array.isArray(urgence.attachments) && urgence.attachments.length > 0 ? (
            <Card style={styles.card}>
              <Card.Header style={styles.cardHeader}>
                <h5 className="mb-0">
                  📎 Fichiers attachés ({urgence.attachments.length})
                </h5>
              </Card.Header>
              <Card.Body style={styles.cardBody}>
                {urgence.attachments.map((file) => {
                  // ✅ Vérifier que file existe
                  if (!file || !file._id) {
                    console.warn("Fichier invalide:", file);
                    return null;
                  }

                  return (
                    <div key={file._id} style={styles.attachmentItem}>
                      {/* Aperçu image */}
                      {file.fileType === "image" && file.path && (
                        <img
                          src={`${globalConfig.BACKEND_URL}${file.path}`}
                          alt={file.originalName || "Image"}
                          style={styles.attachmentPreview}
                          onError={(e) => {
                            console.error("Erreur image:", e);
                            e.target.style.display = "none";
                          }}
                        />
                      )}

                      {/* Aperçu vidéo */}
                      {file.fileType === "video" && file.path && (
                        <video
                          controls
                          style={styles.attachmentPreview}
                          onError={(e) => {
                            console.error("Erreur vidéo:", e);
                          }}
                        >
                          <source src={`${globalConfig.BACKEND_URL}${file.path}`} />
                          Vidéo non disponible
                        </video>
                      )}

                      {/* Infos du fichier */}
                      <div style={styles.attachmentInfo}>
                        <div style={styles.attachmentFilename}>
                          {getFileTypeIcon(file.fileType)}{" "}
                          {file.originalName || "Fichier"}
                        </div>
                        <div style={styles.attachmentMeta}>
                          Type: {file.fileType || "unknown"} • Taille:{" "}
                          {formatFileSize(file.fileSize)}
                        </div>
                        <div style={styles.attachmentMeta}>
                          Uploadé:{" "}
                          {file.uploadedAt
                            ? new Date(file.uploadedAt).toLocaleString()
                            : "N/A"}
                        </div>
                        {file.description && (
                          <div style={styles.attachmentMeta}>
                            {file.description}
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      <div style={styles.btnGroup}>
                        <Button
                          size="sm"
                          variant="outline-primary"
                          onClick={() =>
                            handleDownloadFile(file.path, file.originalName)
                          }
                          disabled={!file.path}
                        >
                          📥 Télécharger
                        </Button>

                        <Button
                          size="sm"
                          variant="outline-danger"
                          onClick={() => handleRemoveAttachment(file._id)}
                          disabled={deleting === file._id}
                        >
                          {deleting === file._id ? (
                            <>
                              <Spinner
                                as="span"
                                animation="border"
                                size="sm"
                                className="me-2"
                              />
                              Suppression...
                            </>
                          ) : (
                            "🗑️ Supprimer"
                          )}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </Card.Body>
            </Card>
          ) : (
            <Alert variant="info" style={styles.alertInfo}>
              Aucun fichier attaché à cette urgence
            </Alert>
          )}
        </>
      );
    } catch (err) {
      console.error("❌ Erreur render:", err);
      return (
        <Alert variant="danger">
          Erreur d'affichage: {err.message}
        </Alert>
      );
    }
  };

  return (
    <Modal show={show} onHide={onHide} size="lg" centered scrollable>
      <Modal.Header style={styles.modalHeader} closeButton>
        <Modal.Title>
        </Modal.Title>
      </Modal.Header>

      <Modal.Body style={styles.modalBody}>
        {renderContent()}
      </Modal.Body>

      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>
          Fermer
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
