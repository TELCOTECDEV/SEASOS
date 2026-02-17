import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Row, Col, Card, Button, Form, Spinner } from "react-bootstrap";
import { CircleMarker, MapContainer, Polyline, Popup, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";

import apiClient from "../../../axios";
import urgencyService from "../../../services/urgencyService";
import SocketService from "../../../services/socket.service";
import { success, errorAlert } from "../../../services/alerts";
import DocumentPreviewList from "../../../components/documents/DocumentPreviewList";

const DEFAULT_QUERY = {
  page: 1,
  limit: 10,
  status: "SEMI_VALIDATED",
  type: "",
  sort: "desc",
};

const isFiniteCoord = (value) => Number.isFinite(Number(value));

const toTrackPositions = (points = []) =>
  points
    .filter((point) => isFiniteCoord(point?.lat) && isFiniteCoord(point?.lng))
    .map((point) => [Number(point.lat), Number(point.lng)]);

const toRad = (value) => (value * Math.PI) / 180;

const distanceMeters = (a, b) => {
  if (!a || !b) return 0;
  const R = 6371000;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const x =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLng / 2) * Math.sin(dLng / 2) * Math.cos(lat1) * Math.cos(lat2);
  const c = 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  return R * c;
};

const totalDistanceMeters = (positions = []) => {
  if (!Array.isArray(positions) || positions.length < 2) return 0;
  let sum = 0;
  for (let i = 1; i < positions.length; i += 1) {
    sum += distanceMeters(positions[i - 1], positions[i]);
  }
  return sum;
};

const formatDate = (value) => {
  if (!value) return "N/A";
  try {
    return new Date(value).toLocaleString();
  } catch (_) {
    return "N/A";
  }
};

const formatDuration = (start, end) => {
  if (!start || !end) return "N/A";
  const ms = new Date(end).getTime() - new Date(start).getTime();
  if (!Number.isFinite(ms) || ms <= 0) return "N/A";
  const totalMinutes = Math.round(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours <= 0) return `${minutes} min`;
  return `${hours} h ${minutes} min`;
};

function TrackPreviewMap({ urgence, positions }) {
  const hasUrgencePosition =
    isFiniteCoord(urgence?.position?.latitude) && isFiniteCoord(urgence?.position?.longitude);

  if (!hasUrgencePosition && positions.length === 0) {
    return (
      <div className="text-muted small border rounded p-3 bg-light">
        Aucune coordonnee disponible pour ce trajet.
      </div>
    );
  }

  const urgencePos = hasUrgencePosition
    ? [Number(urgence.position.latitude), Number(urgence.position.longitude)]
    : null;

  const startPos = positions[0] || urgencePos;
  const endPos = positions[positions.length - 1] || urgencePos;
  const center = positions[Math.floor(positions.length / 2)] || urgencePos || [36.8, 10.17];

  return (
    <div style={{ height: 330, width: "100%", borderRadius: 10, overflow: "hidden", border: "1px solid #e3edf6" }}>
      <MapContainer center={center} zoom={11} style={{ height: "100%", width: "100%" }} scrollWheelZoom>
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {positions.length >= 2 && (
          <Polyline
            positions={positions}
            pathOptions={{ color: "#0f172a", weight: 5, opacity: 0.8 }}
          />
        )}

        {urgencePos && (
          <CircleMarker
            center={urgencePos}
            radius={8}
            pathOptions={{ color: "#dc2626", fillColor: "#dc2626", fillOpacity: 0.85 }}
          >
            <Popup>Position urgence</Popup>
          </CircleMarker>
        )}

        {startPos && (
          <CircleMarker
            center={startPos}
            radius={7}
            pathOptions={{ color: "#16a34a", fillColor: "#16a34a", fillOpacity: 0.9 }}
          >
            <Popup>Debut trajet patrol</Popup>
          </CircleMarker>
        )}

        {endPos && (
          <CircleMarker
            center={endPos}
            radius={7}
            pathOptions={{ color: "#f97316", fillColor: "#f97316", fillOpacity: 0.9 }}
          >
            <Popup>Fin trajet patrol</Popup>
          </CircleMarker>
        )}
      </MapContainer>
    </div>
  );
}

export default function CompletedEmergenciesReview() {
  const [query, setQuery] = useState(DEFAULT_QUERY);
  const [data, setData] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [savingById, setSavingById] = useState({});
  const [noteById, setNoteById] = useState({});
  const [runningDedup, setRunningDedup] = useState(false);
  const [lastDedupStats, setLastDedupStats] = useState(null);
  const [trackById, setTrackById] = useState({});
  const [trackLoadingById, setTrackLoadingById] = useState({});
  const [selectedTrackUrgenceId, setSelectedTrackUrgenceId] = useState(null);

  const fetchCompleted = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get("/api/urgences", { params: query });
      const rows = res.data?.data || [];
      setData(rows);
      setTotalPages(res.data?.totalPages || 1);
    } catch (err) {
      console.error("Fetch completed urgences:", err);
      errorAlert("Impossible de charger les urgences completed.");
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    fetchCompleted();
  }, [fetchCompleted]);

  useEffect(() => {
    const socket = SocketService.connect();
    const refresh = () => fetchCompleted();

    socket?.on("urgence:updated", refresh);
    socket?.on("urgence:completed", refresh);

    return () => {
      socket?.off("urgence:updated", refresh);
      socket?.off("urgence:completed", refresh);
    };
  }, [fetchCompleted]);

  useEffect(() => {
    if (!selectedTrackUrgenceId) return;
    const stillVisible = data.some((u) => u._id === selectedTrackUrgenceId);
    if (!stillVisible) {
      setSelectedTrackUrgenceId(null);
    }
  }, [data, selectedTrackUrgenceId]);

  const validateAndArchive = async (urgence) => {
    if (!urgence?._id) return;
    if (urgence.isDeleted) {
      errorAlert("Cette urgence est deja archivee.");
      return;
    }
    if (
      !window.confirm(
        "Valider et archiver cette urgence ? Les donnees sensibles seront supprimees."
      )
    ) {
      return;
    }

    setSavingById((prev) => ({ ...prev, [urgence._id]: true }));
    try {
      await urgencyService.validateAndArchive(
        urgence._id,
        noteById[urgence._id] || ""
      );
      success("Urgence validee puis archivee.");
      await fetchCompleted();
    } catch (err) {
      errorAlert(err?.response?.data?.message || "Echec validation archivage.");
    } finally {
      setSavingById((prev) => ({ ...prev, [urgence._id]: false }));
    }
  };

  const openTrack = async (urgence) => {
    if (!urgence?._id) return;
    setSelectedTrackUrgenceId(urgence._id);

    if (trackById[urgence._id] || trackLoadingById[urgence._id]) {
      return;
    }

    setTrackLoadingById((prev) => ({ ...prev, [urgence._id]: true }));
    try {
      const track = await urgencyService.getPatrolTrack(urgence._id);
      setTrackById((prev) => ({ ...prev, [urgence._id]: track }));
    } catch (err) {
      errorAlert(err?.response?.data?.message || "Trajet patrol indisponible.");
    } finally {
      setTrackLoadingById((prev) => ({ ...prev, [urgence._id]: false }));
    }
  };

  const runDedupNow = async () => {
    if (!window.confirm("Executer la deduplication maintenant ?")) {
      return;
    }
    setRunningDedup(true);
    try {
      const result = await urgencyService.runDedupNow();
      setLastDedupStats(result?.stats || null);
      success(result?.message || "Deduplication executee.");
      await fetchCompleted();
    } catch (err) {
      errorAlert(err?.response?.data?.message || "Echec deduplication.");
    } finally {
      setRunningDedup(false);
    }
  };

  const selectedTrackData = selectedTrackUrgenceId
    ? trackById[selectedTrackUrgenceId] || null
    : null;

  const selectedTrackLoading = selectedTrackUrgenceId
    ? Boolean(trackLoadingById[selectedTrackUrgenceId])
    : false;

  const selectedUrgence = useMemo(() => {
    if (!selectedTrackUrgenceId) return null;
    return data.find((urgence) => urgence._id === selectedTrackUrgenceId) || selectedTrackData?.urgence || null;
  }, [data, selectedTrackData, selectedTrackUrgenceId]);

  const selectedTrackPositions = useMemo(() => {
    return toTrackPositions(selectedTrackData?.points || []);
  }, [selectedTrackData]);

  const selectedDistanceKm = useMemo(() => {
    const meters = totalDistanceMeters(selectedTrackPositions);
    return (meters / 1000).toFixed(2);
  }, [selectedTrackPositions]);

  const selectedDuration = useMemo(() => {
    return formatDuration(selectedTrackData?.meta?.startTime, selectedTrackData?.meta?.endTime);
  }, [selectedTrackData]);

  const selectedAttachments = useMemo(() => {
    const attachments = selectedTrackData?.urgence?.attachments;
    if (!Array.isArray(attachments)) return [];
    return attachments;
  }, [selectedTrackData]);

  return (
    <Row>
      <Col sm="12">
        <Card>
          <Card.Header className="d-flex justify-content-between align-items-center">
            <div>
              <h4 className="mb-0">Validation Admin</h4>
              <small className="text-muted">
                Urgences semi validees par inspecteur a valider puis archiver
              </small>
            </div>
            <Button
              variant="outline-dark"
              size="sm"
              disabled={runningDedup}
              onClick={runDedupNow}
            >
              {runningDedup ? "Dedup en cours..." : "Run Dedup Now"}
            </Button>
          </Card.Header>
          <Card.Body>
            {lastDedupStats && (
              <div className="alert alert-info py-2 mb-3">
                <strong>Dernier dedup:</strong>{" "}
                scanned={lastDedupStats.scanned}, merged={lastDedupStats.mergedCount}, archived={lastDedupStats.archivedCount}, decimals={lastDedupStats.decimals}
              </div>
            )}
            {loading ? (
              <div className="text-center py-4">
                <Spinner animation="border" />
              </div>
            ) : data.length === 0 ? (
              <p className="text-muted text-center mb-0">
                Aucune urgence semi validee a valider.
              </p>
            ) : (
              <div className="table-responsive">
                <table className="table table-striped align-middle">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Type</th>
                      <th>Zone</th>
                      <th>Inspecteur</th>
                      <th>Note Patrol</th>
                      <th>Note Admin</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map((u) => (
                      <tr key={u._id}>
                        <td>{new Date(u.completedAt || u.updatedAt).toLocaleString()}</td>
                        <td>{u.type}</td>
                        <td>{u.zone || "N/A"}</td>
                        <td>{u.assignedInspector?.fullname || "N/A"}</td>
                        <td>{u.description || "Aucune note"}</td>
                        <td style={{ minWidth: 220 }}>
                          <Form.Control
                            size="sm"
                            value={noteById[u._id] ?? ""}
                            onChange={(e) =>
                              setNoteById((prev) => ({
                                ...prev,
                                [u._id]: e.target.value,
                              }))
                            }
                            placeholder="Validation admin (optionnel)"
                          />
                        </td>
                        <td>
                          <div className="d-flex gap-2 flex-wrap">
                            <Button
                              size="sm"
                              variant="outline-primary"
                              disabled={Boolean(trackLoadingById[u._id])}
                              onClick={() => openTrack(u)}
                            >
                              {trackLoadingById[u._id] ? "..." : selectedTrackUrgenceId === u._id ? "Trajet ouvert" : "Voir trajet"}
                            </Button>
                            <Button
                              size="sm"
                              variant="dark"
                              disabled={!!savingById[u._id] || u.isDeleted}
                              onClick={() => validateAndArchive(u)}
                            >
                              {u.isDeleted ? "Archivee" : savingById[u._id] ? "..." : "Valider + Archiver"}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {selectedTrackUrgenceId && (
              <div className="mt-3 border rounded p-3" style={{ background: "#f8fbff" }}>
                <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-2">
                  <div>
                    <h6 className="mb-1">Apercu trajet patrouille</h6>
                    <small className="text-muted">
                      Urgence ID: {selectedTrackUrgenceId}
                    </small>
                  </div>
                  <Button
                    size="sm"
                    variant="outline-secondary"
                    onClick={() => setSelectedTrackUrgenceId(null)}
                  >
                    Fermer apercu
                  </Button>
                </div>

                {selectedTrackLoading ? (
                  <div className="text-center py-3">
                    <Spinner animation="border" size="sm" />
                  </div>
                ) : !selectedTrackData ? (
                  <p className="text-muted mb-0">Aucune donnee de trajet pour cette urgence.</p>
                ) : (
                  <>
                    <div className="d-flex gap-2 flex-wrap mb-3">
                      <span className="badge bg-dark">Points: {selectedTrackData?.meta?.count || selectedTrackPositions.length}</span>
                      <span className="badge bg-primary">Distance: {selectedDistanceKm} km</span>
                      <span className="badge bg-success">Duree: {selectedDuration}</span>
                      <span className="badge bg-secondary">Debut: {formatDate(selectedTrackData?.meta?.startTime)}</span>
                      <span className="badge bg-secondary">Fin: {formatDate(selectedTrackData?.meta?.endTime)}</span>
                    </div>

                    {selectedUrgence?.description && (
                      <div className="alert alert-warning py-2">
                        <strong>Note inspecteur:</strong> {selectedUrgence.description}
                      </div>
                    )}

                    <div className="mb-3">
                      <strong className="d-block mb-2">Medias inspecteur</strong>
                      <DocumentPreviewList docs={selectedAttachments} />
                    </div>

                    <TrackPreviewMap
                      urgence={selectedUrgence || selectedTrackData?.urgence}
                      positions={selectedTrackPositions}
                    />
                  </>
                )}
              </div>
            )}

            <div className="d-flex justify-content-between align-items-center mt-3">
              <Button
                disabled={query.page <= 1}
                onClick={() =>
                  setQuery((prev) => ({ ...prev, page: prev.page - 1 }))
                }
              >
                Precedent
              </Button>
              <span>
                Page {query.page} / {totalPages}
              </span>
              <Button
                disabled={query.page >= totalPages}
                onClick={() =>
                  setQuery((prev) => ({ ...prev, page: prev.page + 1 }))
                }
              >
                Suivant
              </Button>
            </div>
          </Card.Body>
        </Card>
      </Col>
    </Row>
  );
}
