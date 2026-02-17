import React, { useCallback, useEffect, useState } from "react";
import { Row, Col, Card, Button, Form, Spinner, Badge } from "react-bootstrap";
import urgencyService from "../../../services/urgencyService";
import { errorAlert, success } from "../../../services/alerts";

function statusVariant(status) {
  const normalized = String(status || "").toUpperCase();
  if (normalized === "APPROVED") return "success";
  if (normalized === "PENDING") return "warning";
  if (normalized === "REJECTED") return "danger";
  if (normalized === "NONE") return "secondary";
  return "dark";
}

export default function OwnerBoatsAudit() {
  const [filters, setFilters] = useState({
    ownerUserId: "",
    ownerName: "",
    ownerCin: "",
  });
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [audit, setAudit] = useState(null);

  const loadAudit = useCallback(async (nextFilters = {}) => {
    setLoading(true);
    try {
      const res = await urgencyService.getOwnerBoatAudit(nextFilters);
      setAudit(res);
    } catch (err) {
      console.error("Owner boat audit:", err);
      errorAlert(err?.response?.data?.message || "Impossible de charger l'audit proprietaire.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAudit({});
  }, [loadAudit]);

  const downloadAuditPdf = async () => {
    setDownloading(true);
    try {
      const res = await urgencyService.downloadOwnerBoatAuditPdf(filters);
      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      const filename =
        /filename="?([^"]+)"?/i.exec(res.headers?.["content-disposition"] || "")?.[1] ||
        "audit_flotte_owner.pdf";

      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      success("Export PDF genere.");
    } catch (err) {
      console.error("Download owner audit pdf:", err);
      errorAlert(err?.response?.data?.message || "Echec export PDF.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Row>
      <Col sm="12">
        <Card>
          <Card.Header className="d-flex justify-content-between align-items-center flex-wrap gap-2">
            <div>
              <h4 className="mb-0">Audit Proprietaires Bateaux</h4>
              <small className="text-muted">
                Controle multi-bateaux par proprietaire et statut acces mer
              </small>
            </div>
            <div className="d-flex gap-2 align-items-center">
              <Form.Control
                size="sm"
                placeholder="ownerUserId (optionnel)"
                value={filters.ownerUserId}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, ownerUserId: e.target.value }))
                }
                style={{ minWidth: 180 }}
              />
              <Form.Control
                size="sm"
                placeholder="Nom propriétaire"
                value={filters.ownerName}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, ownerName: e.target.value }))
                }
                style={{ minWidth: 180 }}
              />
              <Form.Control
                size="sm"
                placeholder="CIN / Passeport"
                value={filters.ownerCin}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, ownerCin: e.target.value }))
                }
                style={{ minWidth: 170 }}
              />
              <Button
                size="sm"
                variant="dark"
                onClick={() => loadAudit(filters)}
                disabled={loading}
              >
                Filtrer
              </Button>
              <Button
                size="sm"
                variant="outline-dark"
                onClick={() => {
                  const empty = { ownerUserId: "", ownerName: "", ownerCin: "" };
                  setFilters(empty);
                  loadAudit(empty);
                }}
                disabled={loading || downloading}
              >
                Reset
              </Button>
              <Button
                size="sm"
                variant="primary"
                onClick={downloadAuditPdf}
                disabled={loading || downloading}
              >
                {downloading ? "Export..." : "Exporter PDF"}
              </Button>
            </div>
          </Card.Header>
          <Card.Body>
            {loading ? (
              <div className="text-center py-4">
                <Spinner animation="border" />
              </div>
            ) : !audit ? (
              <p className="text-muted text-center mb-0">Aucune donnee d'audit.</p>
            ) : (
              <>
                <Row className="g-2 mb-3">
                  <Col md={2} sm={6}>
                    <Card body className="text-center">
                      <div className="fw-bold">{audit?.summary?.totalBoats ?? 0}</div>
                      <small className="text-muted">Total bateaux</small>
                    </Card>
                  </Col>
                  <Col md={2} sm={6}>
                    <Card body className="text-center">
                      <div className="fw-bold">{audit?.summary?.activeBoats ?? 0}</div>
                      <small className="text-muted">Bateaux actifs</small>
                    </Card>
                  </Col>
                  <Col md={2} sm={6}>
                    <Card body className="text-center">
                      <div className="fw-bold">{audit?.summary?.pendingSeaAccess ?? 0}</div>
                      <small className="text-muted">Acces PENDING</small>
                    </Card>
                  </Col>
                  <Col md={2} sm={6}>
                    <Card body className="text-center">
                      <div className="fw-bold">{audit?.summary?.approvedSeaAccess ?? 0}</div>
                      <small className="text-muted">Acces APPROVED</small>
                    </Card>
                  </Col>
                  <Col md={2} sm={6}>
                    <Card body className="text-center">
                      <div className="fw-bold">{audit?.summary?.rejectedSeaAccess ?? 0}</div>
                      <small className="text-muted">Acces REJECTED</small>
                    </Card>
                  </Col>
                  <Col md={2} sm={6}>
                    <Card body className="text-center">
                      <div className="fw-bold">{audit?.ownerUserId || "N/A"}</div>
                      <small className="text-muted">Owner ID</small>
                    </Card>
                  </Col>
                </Row>

                <div className="table-responsive">
                  <table className="table table-striped align-middle">
                    <thead>
                      <tr>
                        <th>Bateau</th>
                        <th>Serial</th>
                        <th>Type</th>
                        <th>Owner</th>
                        <th>CIN/PASS</th>
                        <th>Actif</th>
                        <th>Acces mer</th>
                        <th>Cree le</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(audit?.boats || []).map((b) => (
                        <tr key={b._id}>
                          <td>{b.name || "N/A"}</td>
                          <td>{b.serialNumber || "N/A"}</td>
                          <td>{b.type || "N/A"}</td>
                          <td>{b.ownerUserName || b.ownerName || "N/A"}</td>
                          <td>{b.ownerCin || b.ownerIdentityNumber || "N/A"}</td>
                          <td>
                            <Badge bg={b.isActive ? "success" : "secondary"}>
                              {b.isActive ? "ACTIVE" : "INACTIVE"}
                            </Badge>
                          </td>
                          <td>
                            <Badge bg={statusVariant(b.seaAccessStatus)}>
                              {b.seaAccessStatus || "NONE"}
                            </Badge>
                          </td>
                          <td>
                            {b.createdAt ? new Date(b.createdAt).toLocaleString() : "N/A"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </Card.Body>
        </Card>
      </Col>
    </Row>
  );
}
