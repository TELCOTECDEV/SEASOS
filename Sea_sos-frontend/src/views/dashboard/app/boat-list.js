import { useCallback, useEffect, useState } from "react";
import {
  Row,
  Col,
  Card,
  Button,
  Modal,
  Form,
  InputGroup,
  Badge,
  Alert,
  Spinner,
} from "react-bootstrap";
import {
  FaSearch,
  FaFilter,
  FaUndo,
  FaTrash,
  FaInfoCircle,
  FaPowerOff,
} from "react-icons/fa";
import DocumentPreviewList from "../../../components/documents/DocumentPreviewList";
import {
  getAllBoats,
  searchBoats,
  setBoatActive,
  setBoatInactive,
  deleteBoat,
  visualisePdfFiles,
  handleApiError,
} from "services/boatServices";
import "./boat-list.css";

const EMPTY_FILTERS = {
  name: "",
  ownerName: "",
  ownerCin: "",
  type: "",
  serialNumber: "",
};

const hasActiveFilters = (filters) =>
  Object.values(filters).some((value) => String(value || "").trim() !== "");

const BoatList = () => {
  const [loadingPage, setLoadingPage] = useState(false);
  const [rowActionId, setRowActionId] = useState("");
  const [boatList, setBoatList] = useState([]);

  const [selectedBoat, setSelectedBoat] = useState(null);
  const [showBoatModal, setShowBoatModal] = useState(false);
  const [boatDocs, setBoatDocs] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [docsError, setDocsError] = useState("");

  const [page, setPage] = useState(0);
  const [size, setSize] = useState(5);
  const [totalPages, setTotalPages] = useState(0);

  const [alertMessage, setAlertMessage] = useState("");
  const [alertVariant, setAlertVariant] = useState("success");

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [debouncedFilters, setDebouncedFilters] = useState(EMPTY_FILTERS);

  const loadBoats = useCallback(async (activeFilters, activePage, activeSize) => {
    setLoadingPage(true);
    try {
      const data = hasActiveFilters(activeFilters)
        ? await searchBoats(activeFilters, activePage, activeSize)
        : await getAllBoats(activePage, activeSize);

      setBoatList(Array.isArray(data?.boats) ? data.boats : []);
      setTotalPages(Number(data?.totalPages || 0));
    } catch (err) {
      setAlertMessage(handleApiError(err));
      setAlertVariant("danger");
      setBoatList([]);
      setTotalPages(0);
    } finally {
      setLoadingPage(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilters(filters);
      setPage((current) => (current === 0 ? current : 0));
    }, 350);
    return () => clearTimeout(timer);
  }, [filters]);

  useEffect(() => {
    loadBoats(debouncedFilters, page, size);
  }, [debouncedFilters, page, size, loadBoats]);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const applyFiltersNow = () => {
    setDebouncedFilters(filters);
    setPage(0);
  };

  const resetFilters = () => {
    setFilters(EMPTY_FILTERS);
    setDebouncedFilters(EMPTY_FILTERS);
    setPage(0);
  };

  const handleActivateBoat = async (boat) => {
    if (!boat?._id) return;

    let deactivationNote = "";
    if (boat.isActive) {
      deactivationNote = window.prompt(
        `Motif de desactivation pour "${boat.name}" (obligatoire):`,
      );
      if (!deactivationNote || !deactivationNote.trim()) {
        setAlertMessage("Motif obligatoire pour desactiver le bateau.");
        setAlertVariant("warning");
        return;
      }
    }

    setRowActionId(boat._id);
    try {
      if (boat.isActive) {
        await setBoatInactive(boat._id, deactivationNote.trim());
        setAlertMessage(`Le bateau "${boat.name}" est desormais inactif.`);
      } else {
        await setBoatActive(boat._id, "Bateau reactive par administration");
        setAlertMessage(`Le bateau "${boat.name}" est desormais actif.`);
      }
      setAlertVariant("success");
      await loadBoats(debouncedFilters, page, size);
    } catch (err) {
      setAlertMessage(handleApiError(err));
      setAlertVariant("danger");
    } finally {
      setRowActionId("");
    }
  };

  const handleDeleteBoat = async (boat) => {
    if (!boat?._id) return;
    const confirmed = window.confirm(
      `Supprimer definitivement le bateau "${boat?.name || ""}" ?`,
    );
    if (!confirmed) return;

    setRowActionId(boat._id);
    try {
      await deleteBoat(boat._id);
      setAlertMessage(`Le bateau "${boat.name}" a ete supprime.`);
      setAlertVariant("success");
      await loadBoats(debouncedFilters, page, size);
    } catch (err) {
      setAlertMessage(handleApiError(err));
      setAlertVariant("danger");
    } finally {
      setRowActionId("");
    }
  };

  const openBoatDetails = async (boat) => {
    if (!boat?._id) return;
    setSelectedBoat(boat);
    setShowBoatModal(true);
    setLoadingDocs(true);
    setDocsError("");
    setBoatDocs([]);

    try {
      const docs = await visualisePdfFiles(boat._id);
      setBoatDocs(Array.isArray(docs) ? docs : []);
    } catch (err) {
      const message = handleApiError(err);
      if (message.toLowerCase().includes("aucun fichier")) {
        setBoatDocs([]);
      } else {
        setDocsError(message);
      }
    } finally {
      setLoadingDocs(false);
    }
  };

  const closeBoatDetails = () => {
    setShowBoatModal(false);
    setSelectedBoat(null);
    setBoatDocs([]);
    setDocsError("");
  };

  const isRowLoading = (boatId) => rowActionId === boatId;

  return (
    <div className="boatlist-root">
      {alertMessage && (
        <Alert
          variant={alertVariant}
          onClose={() => setAlertMessage("")}
          dismissible
          className="mt-3"
        >
          {alertMessage}
        </Alert>
      )}

      <Card className="mb-4 shadow-sm">
        <Card.Body>
          <Card.Title>Filtres des bateaux</Card.Title>
          <Row className="g-3">
            <Col lg={3} md={6}>
              <InputGroup>
                <InputGroup.Text>
                  <FaSearch />
                </InputGroup.Text>
                <Form.Control
                  type="text"
                  placeholder="Nom du bateau"
                  value={filters.name}
                  onChange={(e) => updateFilter("name", e.target.value)}
                />
              </InputGroup>
            </Col>
            <Col lg={3} md={6}>
              <Form.Control
                type="text"
                placeholder="Proprietaire"
                value={filters.ownerName}
                onChange={(e) => updateFilter("ownerName", e.target.value)}
              />
            </Col>
            <Col lg={2} md={6}>
              <Form.Control
                type="text"
                placeholder="CIN / Passeport"
                value={filters.ownerCin}
                onChange={(e) => updateFilter("ownerCin", e.target.value)}
              />
            </Col>
            <Col lg={2} md={6}>
              <Form.Control
                type="text"
                placeholder="Numero de serie"
                value={filters.serialNumber}
                onChange={(e) => updateFilter("serialNumber", e.target.value)}
              />
            </Col>
            <Col lg={2} md={6}>
              <Form.Select
                value={filters.type}
                onChange={(e) => updateFilter("type", e.target.value)}
              >
                <option value="">Tous les types</option>
                <option value="sailboat">Voilier</option>
                <option value="motorboat">Bateau a moteur</option>
                <option value="yacht">Yacht</option>
                <option value="fishing boat">Bateau de peche</option>
                <option value="other">Autre</option>
              </Form.Select>
            </Col>
          </Row>

          <div className="boatlist-toolbar mt-3">
            <div className="boatlist-toolbar-actions">
              <Button variant="outline-secondary" onClick={resetFilters}>
                <FaUndo /> Reinitialiser
              </Button>
              <Button variant="primary" onClick={applyFiltersNow}>
                <FaFilter /> Appliquer
              </Button>
            </div>
            <div className="boatlist-page-size">
              <span>Afficher:</span>
              <Form.Select
                value={size}
                onChange={(e) => {
                  setSize(parseInt(e.target.value, 10));
                  setPage(0);
                }}
              >
                <option value={5}>5 / page</option>
                <option value={10}>10 / page</option>
                <option value={15}>15 / page</option>
              </Form.Select>
            </div>
          </div>
        </Card.Body>
      </Card>

      <Row>
        <Col sm="12">
          <Card>
            <Card.Header className="d-flex justify-content-between align-items-center flex-wrap">
              <h4 className="card-title mb-0">Liste des bateaux</h4>
              {loadingPage && (
                <span className="text-muted d-inline-flex align-items-center gap-2">
                  <Spinner animation="border" size="sm" /> Chargement...
                </span>
              )}
            </Card.Header>

            <Card.Body>
              <div className="boatlist-table-wrap table-responsive">
                <table className="table table-striped table-hover align-middle boatlist-table">
                  <thead>
                    <tr>
                      <th>Serial</th>
                      <th>Nom</th>
                      <th>Proprietaire</th>
                      <th>CIN/PASS</th>
                      <th>Telephone</th>
                      <th>Type</th>
                      <th>Statut</th>
                      <th>Clarification owner</th>
                      <th className="boatlist-actions-col">Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {boatList.length > 0 ? (
                      boatList.map((boat) => {
                        const statusLabel = boat.isActive ? "Actif" : "Inactif";
                        const statusClass = boat.isActive ? "bg-success" : "bg-warning";
                        const correctionStatus = (
                          boat.ownerCorrectionStatus || "NONE"
                        ).toUpperCase();
                        const correctionNote = boat.ownerCorrectionNote || "";
                        const loadingRow = isRowLoading(boat._id);

                        return (
                          <tr key={boat._id}>
                            <td>
                              <span className="badge bg-info">{boat.serialNumber}</span>
                            </td>
                            <td>{boat.name}</td>
                            <td>{boat.ownerUserName || boat.ownerName || "-"}</td>
                            <td>{boat.ownerCin || boat.ownerIdentityNumber || "-"}</td>
                            <td>{boat.ownerPhone || "-"}</td>
                            <td>
                              <span className="badge bg-secondary">{boat.type}</span>
                            </td>
                            <td>
                              <span className={`badge ${statusClass}`}>{statusLabel}</span>
                            </td>
                            <td className="boatlist-note-cell">
                              {correctionStatus === "PENDING" ? (
                                <div>
                                  <span className="badge bg-info">{correctionStatus}</span>
                                  {correctionNote ? (
                                    <div className="small text-muted mt-1">{correctionNote}</div>
                                  ) : null}
                                </div>
                              ) : correctionStatus === "RESOLVED" ? (
                                <span className="badge bg-success">RESOLVED</span>
                              ) : (
                                <span className="text-muted">-</span>
                              )}
                            </td>
                            <td>
                              <div className="boatlist-actions">
                                <Button
                                  size="sm"
                                  variant="outline-primary"
                                  className="boatlist-action-btn"
                                  onClick={() => openBoatDetails(boat)}
                                  disabled={loadingRow}
                                  title="Voir le dossier bateau"
                                >
                                  <FaInfoCircle /> Details
                                </Button>
                                <Button
                                  size="sm"
                                  variant={boat.isActive ? "danger" : "success"}
                                  className="boatlist-action-btn"
                                  onClick={() => handleActivateBoat(boat)}
                                  disabled={loadingRow}
                                  title={boat.isActive ? "Desactiver" : "Activer"}
                                >
                                  <FaPowerOff />
                                  {loadingRow
                                    ? "..."
                                    : boat.isActive
                                      ? "Desactiver"
                                      : "Activer"}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline-danger"
                                  className="boatlist-action-btn"
                                  onClick={() => handleDeleteBoat(boat)}
                                  disabled={loadingRow}
                                  title="Supprimer bateau"
                                >
                                  <FaTrash /> Supprimer
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan="9" className="text-center text-muted py-4">
                          Aucun bateau trouve
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="boatlist-pagination mt-3">
                <Button disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                  Precedent
                </Button>
                <span>
                  Page {totalPages === 0 ? 0 : page + 1} / {totalPages}
                </span>
                <Button
                  disabled={totalPages === 0 || page + 1 >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Suivant
                </Button>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Modal show={showBoatModal} onHide={closeBoatDetails} size="lg" centered>
        <Modal.Header closeButton>
          <Modal.Title>Dossier bateau</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedBoat ? (
            <>
              <div className="boatlist-modal-summary">
                <div className="boatlist-modal-item">
                  <span className="boatlist-modal-label">Serial</span>
                  <span>{selectedBoat.serialNumber || "-"}</span>
                </div>
                <div className="boatlist-modal-item">
                  <span className="boatlist-modal-label">Nom</span>
                  <span>{selectedBoat.name || "-"}</span>
                </div>
                <div className="boatlist-modal-item">
                  <span className="boatlist-modal-label">Type</span>
                  <span>{selectedBoat.type || "-"}</span>
                </div>
                <div className="boatlist-modal-item">
                  <span className="boatlist-modal-label">Proprietaire</span>
                  <span>{selectedBoat.ownerUserName || selectedBoat.ownerName || "-"}</span>
                </div>
                <div className="boatlist-modal-item">
                  <span className="boatlist-modal-label">CIN/PASS</span>
                  <span>{selectedBoat.ownerCin || selectedBoat.ownerIdentityNumber || "-"}</span>
                </div>
                <div className="boatlist-modal-item">
                  <span className="boatlist-modal-label">Telephone</span>
                  <span>{selectedBoat.ownerPhone || "-"}</span>
                </div>
                <div className="boatlist-modal-item">
                  <span className="boatlist-modal-label">Statut</span>
                  <Badge bg={selectedBoat.isActive ? "success" : "warning"}>
                    {selectedBoat.isActive ? "Actif" : "Inactif"}
                  </Badge>
                </div>
                <div className="boatlist-modal-item">
                  <span className="boatlist-modal-label">Statut bateau</span>
                  <span>{selectedBoat.status || "-"}</span>
                </div>
              </div>

              <div className="boatlist-modal-docs">
                <h6 className="mb-2">Documents du bateau</h6>
                {loadingDocs ? (
                  <div className="text-muted d-flex align-items-center gap-2">
                    <Spinner animation="border" size="sm" />
                    Chargement des documents...
                  </div>
                ) : docsError ? (
                  <Alert variant="warning" className="mb-0">
                    {docsError}
                  </Alert>
                ) : boatDocs.length > 0 ? (
                  <DocumentPreviewList docs={boatDocs} />
                ) : (
                  <p className="text-muted mb-0">Aucun document disponible.</p>
                )}
              </div>
            </>
          ) : null}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={closeBoatDetails}>
            Fermer
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default BoatList;
