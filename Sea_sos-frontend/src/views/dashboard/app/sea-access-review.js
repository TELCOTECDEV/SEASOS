import React, { useCallback, useEffect, useState } from "react";
import { Row, Col, Card, Button, Form, Spinner, Badge } from "react-bootstrap";
import urgencyService from "../../../services/urgencyService";
import { success, errorAlert } from "../../../services/alerts";

const STATUS_OPTIONS = ["PENDING", "APPROVED", "REJECTED"];

function extractFilename(contentDisposition) {
  if (!contentDisposition) return "autorisation_acces_mer.pdf";
  const match = /filename="?([^"]+)"?/i.exec(contentDisposition);
  return match?.[1] || "autorisation_acces_mer.pdf";
}

export default function SeaAccessReview() {
  const [status, setStatus] = useState("PENDING");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [savingById, setSavingById] = useState({});
  const [noteById, setNoteById] = useState({});

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await urgencyService.getSeaAccessRequests(status);
      setRows(res?.boats || []);
    } catch (err) {
      errorAlert(err?.response?.data?.message || "Impossible de charger les demandes.");
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const review = async (boatId, decision) => {
    if (!window.confirm(`Confirmer la decision ${decision} ?`)) return;
    setSavingById((prev) => ({ ...prev, [boatId]: true }));
    try {
      await urgencyService.reviewSeaAccessRequest(
        boatId,
        decision,
        noteById[boatId] || ""
      );
      success(
        decision === "APPROVED"
          ? "Acces a la mer approuve."
          : "Demande rejetee."
      );
      await loadData();
    } catch (err) {
      errorAlert(err?.response?.data?.message || "Echec de la revue.");
    } finally {
      setSavingById((prev) => ({ ...prev, [boatId]: false }));
    }
  };

  const downloadPermit = async (boatId) => {
    setSavingById((prev) => ({ ...prev, [boatId]: true }));
    try {
      const res = await urgencyService.downloadSeaAccessPermitPdf(boatId);
      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = extractFilename(res.headers?.["content-disposition"]);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      success("Autorisation PDF generee.");
    } catch (err) {
      errorAlert(err?.response?.data?.message || "Echec generation PDF.");
    } finally {
      setSavingById((prev) => ({ ...prev, [boatId]: false }));
    }
  };

  return (
    <Row>
      <Col sm="12">
        <Card>
          <Card.Header className="d-flex justify-content-between align-items-center">
            <div>
              <h4 className="mb-0">Demandes Acces Mer</h4>
              <small className="text-muted">
                Validation police maritime et generation des autorisations
              </small>
            </div>
            <div className="d-flex gap-2 align-items-center">
              <Form.Select
                size="sm"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Form.Select>
              <Button size="sm" variant="outline-dark" onClick={loadData}>
                Rafraichir
              </Button>
            </div>
          </Card.Header>
          <Card.Body>
            {loading ? (
              <div className="text-center py-4">
                <Spinner animation="border" />
              </div>
            ) : rows.length === 0 ? (
              <p className="text-center text-muted mb-0">Aucune demande.</p>
            ) : (
              <div className="table-responsive">
                <table className="table table-striped align-middle">
                  <thead>
                    <tr>
                      <th>Bateau</th>
                      <th>Proprietaire</th>
                      <th>Depart</th>
                      <th>Personnes</th>
                      <th>Jours</th>
                      <th>Statut</th>
                      <th>Note</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((b) => (
                      <tr key={b._id}>
                        <td>
                          <div>{b.name || "N/A"}</div>
                          <small className="text-muted">{b.serialNumber || "N/A"}</small>
                        </td>
                        <td>
                          <div>{b.ownerName || b.ownerUser?.fullname || "N/A"}</div>
                          <small className="text-muted">{b.ownerPhone || b.ownerUser?.phone || "N/A"}</small>
                        </td>
                        <td>
                          <div>{b.seaAccessDeparturePort || "N/A"}</div>
                          <small className="text-muted">
                            {b.seaAccessDepartureTime
                              ? new Date(b.seaAccessDepartureTime).toLocaleString()
                              : "N/A"}
                          </small>
                        </td>
                        <td>{b.seaAccessPassengerCount ?? "N/A"}</td>
                        <td>{b.seaAccessEstimatedDays ?? "N/A"}</td>
                        <td>
                          <Badge bg={
                            b.seaAccessStatus === "APPROVED"
                              ? "success"
                              : b.seaAccessStatus === "REJECTED"
                              ? "danger"
                              : "warning"
                          }>
                            {b.seaAccessStatus || "N/A"}
                          </Badge>
                        </td>
                        <td style={{ minWidth: 220 }}>
                          <Form.Control
                            size="sm"
                            value={noteById[b._id] ?? ""}
                            onChange={(e) =>
                              setNoteById((prev) => ({
                                ...prev,
                                [b._id]: e.target.value,
                              }))
                            }
                            placeholder="Note admin (optionnel)"
                          />
                        </td>
                        <td>
                          <div className="d-flex gap-2">
                            {status === "PENDING" && (
                              <>
                                <Button
                                  size="sm"
                                  variant="success"
                                  disabled={!!savingById[b._id]}
                                  onClick={() => review(b._id, "APPROVED")}
                                >
                                  Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="danger"
                                  disabled={!!savingById[b._id]}
                                  onClick={() => review(b._id, "REJECTED")}
                                >
                                  Reject
                                </Button>
                              </>
                            )}
                            {b.seaAccessStatus === "APPROVED" && (
                              <Button
                                size="sm"
                                variant="dark"
                                disabled={!!savingById[b._id]}
                                onClick={() => downloadPermit(b._id)}
                              >
                                PDF
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card.Body>
        </Card>
      </Col>
    </Row>
  );
}
