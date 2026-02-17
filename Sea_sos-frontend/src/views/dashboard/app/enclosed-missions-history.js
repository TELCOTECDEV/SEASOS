import React, { useCallback, useEffect, useState } from "react";
import { Row, Col, Card, Button, Form, Spinner } from "react-bootstrap";
import { useNavigate } from "react-router-dom";

import apiClient from "../../../axios";
import globalConfig from "../../../services/config";
import SocketService from "../../../services/socket.service";
import EmergencyDetailsModal from "./Emergencydetailsmodal";
import urgencyService from "../../../services/urgencyService";
import { success, errorAlert } from "../../../services/alerts";
import styles from "./emergency.module.css";
import "bootstrap/dist/css/bootstrap.css";

const DEFAULT_QUERY = {
  page: 1,
  limit: 10,
  status: "",
  type: "",
  sort: "",
};

const useEmergencies = () => {
  const [data, setData] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState(DEFAULT_QUERY);

  const fetchEmergencies = useCallback(async (q) => {
    setLoading(true);
    try {
      const res = await apiClient.get("/api/urgences", { params: q });
      setData(res.data?.data || []);
      setTotalPages(res.data?.totalPages || 1);
    } catch (err) {
      console.error("Fetch urgences:", err);
      setData([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEmergencies(query);
  }, [query, fetchEmergencies]);

  useEffect(() => {
    const refresh = () => fetchEmergencies(query);
    SocketService.on("urgence:new", refresh);
    SocketService.on("urgence:updated", refresh);
    SocketService.on("urgence:completed", refresh);
    return () => {
      SocketService.off("urgence:new", refresh);
      SocketService.off("urgence:updated", refresh);
      SocketService.off("urgence:completed", refresh);
    };
  }, [fetchEmergencies, query]);

  const updateQuery = (patch) => setQuery((prev) => ({ ...prev, page: 1, ...patch }));
  const changePage = (page) => setQuery((prev) => ({ ...prev, page }));

  return { data, loading, totalPages, query, updateQuery, changePage };
};

export default function EnclosedMissionsHistory() {
  const { data, loading, totalPages, query, updateQuery, changePage } = useEmergencies();

  const navigate = useNavigate();
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedUrgenceId, setSelectedUrgenceId] = useState(null);
  const [inspectors, setInspectors] = useState([]);
  const [selectedInspectorByUrgence, setSelectedInspectorByUrgence] = useState({});
  const [assigningByUrgence, setAssigningByUrgence] = useState({});

  useEffect(() => {
    const loadInspectors = async () => {
      try {
        const result = await urgencyService.getInspectors();
        setInspectors(Array.isArray(result) ? result : []);
      } catch (err) {
        console.error("Fetch inspectors:", err);
      }
    };
    loadInspectors();
  }, []);

  const exportCSV = () => {
    window.open(
      `${globalConfig.BACKEND_URL}/api/urgences/export/csv?${new URLSearchParams(query)}`
    );
  };

  const exportPDF = () => {
    window.open(
      `${globalConfig.BACKEND_URL}/api/urgences/export/pdf?${new URLSearchParams(query)}`
    );
  };

  const goToMap = (urgence) => {
    navigate(`/map?id=${urgence._id}`, { state: { selectedEmergency: urgence } });
  };

  const openDetailsModal = (urgenceId) => {
    setSelectedUrgenceId(urgenceId);
    setShowDetailsModal(true);
  };

  const closeDetailsModal = () => {
    setShowDetailsModal(false);
    setSelectedUrgenceId(null);
  };

  const assignInspector = async (urgence) => {
    if (urgence.status === "COMPLETED") {
      errorAlert("Affectation impossible: urgence deja terminee.");
      return;
    }

    const inspectorId =
      selectedInspectorByUrgence[urgence._id] || urgence.assignedInspector?._id;
    if (!inspectorId) {
      errorAlert("Choisissez un inspecteur.");
      return;
    }
    if (urgence.assignedInspector?._id === inspectorId) {
      errorAlert("Cet inspecteur est deja affecte.");
      return;
    }
    if (!window.confirm("Confirmer l'affectation de l'inspecteur ?")) {
      return;
    }

    setAssigningByUrgence((prev) => ({ ...prev, [urgence._id]: true }));
    try {
      const result = await urgencyService.assignToInspector(urgence._id, inspectorId);
      success(result?.message || "Inspecteur affecte.");
      updateQuery({});
    } catch (err) {
      errorAlert(err?.response?.data?.message || "Echec affectation inspecteur.");
    } finally {
      setAssigningByUrgence((prev) => ({ ...prev, [urgence._id]: false }));
    }
  };

  return (
    <>
      <Row>
        <Col sm="12">
          <Card>
            <Card.Header className={styles.cardHeader}>
              <h4>Historique des urgences</h4>
              <Row className="g-2 mt-2">
                <Col md={3}>
                  <div className={styles.filterSection}>
                    <Form.Select
                      className={styles.formSelect}
                      value={query.status}
                      onChange={(e) => updateQuery({ status: e.target.value })}
                    >
                      <option value="">Tous statuts</option>
                      <option value="NEW">Nouvelle</option>
                      <option value="IN_PROGRESS">En cours</option>
                      <option value="SEMI_VALIDATED">Semi validee</option>
                      <option value="COMPLETED">Cloturee</option>
                    </Form.Select>
                  </div>
                </Col>
                <Col md={3}>
                  <Form.Select
                    className={styles.formSelect}
                    value={query.type}
                    onChange={(e) => updateQuery({ type: e.target.value })}
                  >
                    <option value="">Tous types</option>
                    <option value="MEDICAL">Medical</option>
                    <option value="FIRE">Incendie</option>
                    <option value="RESCUE">Sauvetage</option>
                    <option value="OTHER">Autre</option>
                  </Form.Select>
                </Col>
                <Col md={3} className="d-flex gap-2">
                  <Button variant="outline-success" onClick={exportCSV}>
                    CSV
                  </Button>
                  <Button variant="outline-danger" onClick={exportPDF}>
                    PDF
                  </Button>
                </Col>
              </Row>
            </Card.Header>

            <Card.Body>
              {loading ? (
                <div className="text-center py-4">
                  <Spinner animation="border" />
                </div>
              ) : data.length === 0 ? (
                <p className="text-muted text-center">Aucune urgence trouvee</p>
              ) : (
                <div className={styles.tableFixed}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Type</th>
                        <th>Statut</th>
                        <th>Zone</th>
                        <th>Inspecteur</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.map((u) => (
                        <tr key={u._id}>
                          <td>{new Date(u.createdAt).toLocaleString()}</td>
                          <td>
                            <div className={styles.cellContent}>
                              <span className={`${styles.badge} ${styles[`badgeStatus${u.type}`]}`}>
                                {u.type}
                              </span>
                            </div>
                          </td>
                          <td>
                            <div className={styles.cellContent}>
                              <span className={`${styles.badge} ${styles[`badgeStatus${u.status}`]}`}>
                                {u.status}
                              </span>
                            </div>
                          </td>
                          <td>{u.zone || "N/A"}</td>
                          <td style={{ minWidth: 260 }}>
                            <div className="d-flex gap-2">
                              <Form.Select
                                size="sm"
                                value={selectedInspectorByUrgence[u._id] ?? (u.assignedInspector?._id || "")}
                                onChange={(e) =>
                                  setSelectedInspectorByUrgence((prev) => ({
                                    ...prev,
                                    [u._id]: e.target.value,
                                  }))
                                }
                              >
                                <option value="">Aucun</option>
                                {inspectors.map((ins) => (
                                  <option key={ins._id} value={ins._id}>
                                    {ins.fullname} ({ins.email})
                                  </option>
                                ))}
                              </Form.Select>
                              <Button
                                size="sm"
                                variant="warning"
                                disabled={!!assigningByUrgence[u._id] || u.status === "COMPLETED"}
                                onClick={() => assignInspector(u)}
                              >
                                {assigningByUrgence[u._id] ? "..." : "Affecter"}
                              </Button>
                            </div>
                            {!u.assignedInspector?._id && (
                              <small className="text-danger">
                                Affectation obligatoire avant traitement.
                              </small>
                            )}
                          </td>
                          <td>
                            <div className="d-flex gap-2">
                              <Button
                                size="sm"
                                className={styles.btnInfo}
                                onClick={() => openDetailsModal(u._id)}
                              >
                                Details
                              </Button>
                              <Button
                                size="sm"
                                className={styles.btnPrimary}
                                onClick={() => goToMap(u)}
                              >
                                Carte
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="d-flex justify-content-between align-items-center mt-3">
                <Button
                  disabled={query.page <= 1}
                  onClick={() => changePage(query.page - 1)}
                  className={styles.btn}
                >
                  Precedent
                </Button>

                <span className={styles.paginationInfo}>
                  Page {query.page} / {totalPages}
                </span>

                <Button
                  disabled={query.page >= totalPages}
                  onClick={() => changePage(query.page + 1)}
                  className={styles.btn}
                >
                  Suivant
                </Button>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <EmergencyDetailsModal
        urgenceId={selectedUrgenceId}
        show={showDetailsModal}
        onHide={closeDetailsModal}
      />
    </>
  );
}
