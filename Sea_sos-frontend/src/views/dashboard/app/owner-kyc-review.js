import React, { useCallback, useEffect, useState } from "react";
import { Row, Col, Card, Button, Form, Spinner, Badge } from "react-bootstrap";
import urgencyService from "../../../services/urgencyService";
import { success, errorAlert } from "../../../services/alerts";
import DocumentPreviewList from "../../../components/documents/DocumentPreviewList";

function renderIdentity(owner) {
  const type = owner?.identityType || "N/A";
  const number = owner?.identityNumber || "N/A";
  const nationality = owner?.nationality || "N/A";
  return `${type}: ${number} (${nationality})`;
}

export default function OwnerKycReview() {
  const [owners, setOwners] = useState([]);
  const [loading, setLoading] = useState(false);
  const [savingById, setSavingById] = useState({});
  const [noteById, setNoteById] = useState({});

  const loadPending = useCallback(async () => {
    setLoading(true);
    try {
      const res = await urgencyService.getPendingOwnerApplications();
      setOwners(res?.data || []);
    } catch (err) {
      console.error("Fetch pending owner applications:", err);
      errorAlert("Impossible de charger les demandes KYC.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPending();
  }, [loadPending]);

  const reviewOwner = async (ownerId, decision) => {
    if (!ownerId) return;
    const confirmMsg =
      decision === "APPROVED"
        ? "Valider ce proprietaire et activer son bateau ?"
        : "Rejeter ce proprietaire ?";

    if (!window.confirm(confirmMsg)) return;

    setSavingById((prev) => ({ ...prev, [ownerId]: true }));
    try {
      await urgencyService.reviewOwnerApplication(
        ownerId,
        decision,
        noteById[ownerId] || ""
      );
      success(
        decision === "APPROVED"
          ? "Demande approuvee."
          : "Demande rejetee."
      );
      await loadPending();
    } catch (err) {
      errorAlert(err?.response?.data?.message || "Echec de la revue KYC.");
    } finally {
      setSavingById((prev) => ({ ...prev, [ownerId]: false }));
    }
  };

  return (
    <Row>
      <Col sm="12">
        <Card>
          <Card.Header className="d-flex justify-content-between align-items-center">
            <div>
              <h4 className="mb-0">Owners KYC Review</h4>
              <small className="text-muted">
                Validation admin des proprietaires en attente
              </small>
            </div>
            <Button variant="outline-dark" size="sm" onClick={loadPending} disabled={loading}>
              Rafraichir
            </Button>
          </Card.Header>
          <Card.Body>
            {loading ? (
              <div className="text-center py-4">
                <Spinner animation="border" />
              </div>
            ) : owners.length === 0 ? (
              <p className="text-muted text-center mb-0">
                Aucune demande proprietaire en attente.
              </p>
            ) : (
              <div className="table-responsive">
                <table className="table table-striped align-middle">
                  <thead>
                    <tr>
                      <th>Owner</th>
                      <th>Contact</th>
                      <th>Identite</th>
                      <th>Bateau</th>
                      <th>Documents</th>
                      <th>Note</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {owners.map((owner) => {
                      const docs = owner?.kycDocuments || [];
                      const boat = owner?.ownedBoat;
                      return (
                        <tr key={owner._id}>
                          <td>
                            <div className="fw-semibold">{owner.fullname || "N/A"}</div>
                            <Badge bg="warning" text="dark">PENDING</Badge>
                          </td>
                          <td>
                            <div>{owner.email || "N/A"}</div>
                            <small className="text-muted">{owner.phone || "N/A"}</small>
                          </td>
                          <td>{renderIdentity(owner)}</td>
                          <td>
                            <div>{boat?.name || "N/A"}</div>
                            <small className="text-muted">SN: {boat?.serialNumber || "N/A"}</small>
                          </td>
                          <td style={{ minWidth: 220 }}>
                            <DocumentPreviewList docs={docs} />
                          </td>
                          <td style={{ minWidth: 220 }}>
                            <Form.Control
                              size="sm"
                              value={noteById[owner._id] ?? ""}
                              onChange={(e) =>
                                setNoteById((prev) => ({
                                  ...prev,
                                  [owner._id]: e.target.value,
                                }))
                              }
                              placeholder="Note admin (optionnel)"
                            />
                          </td>
                          <td>
                            <div className="d-flex gap-2">
                              <Button
                                size="sm"
                                variant="success"
                                disabled={!!savingById[owner._id]}
                                onClick={() => reviewOwner(owner._id, "APPROVED")}
                              >
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="danger"
                                disabled={!!savingById[owner._id]}
                                onClick={() => reviewOwner(owner._id, "REJECTED")}
                              >
                                Reject
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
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
