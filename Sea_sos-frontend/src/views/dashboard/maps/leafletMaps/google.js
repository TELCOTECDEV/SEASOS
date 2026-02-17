import React, { useEffect, useMemo, useRef, useState } from "react";
import Card from "../../../../components/Card";
import { Alert, Badge, Button, Col, Form, Row, Spinner } from "react-bootstrap";
import { MapContainer, Marker, Polyline, Popup, TileLayer } from "react-leaflet";
import { useLocation, useOutletContext } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "lazysizes";

import Zones from "./zones";
import LocationMarkers from "./location_marker";
import "./map-style.css";
import "../../../../layouts/dashboard/default.css";
import urgencyService from "../../../../services/urgencyService";
import apiClient from "../../../../axios";
import SocketService from "../../../../services/socket.service";

const OWNER_PAGE_SIZE = 25;
const LIVE_MARKER_LIMIT = 250;

const ownerPositionIcon = L.divIcon({
  className: "owner-live-marker",
  html:
    '<div style="width:28px;height:28px;border-radius:50%;background:#0ea5e9;color:#fff;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.35)">GPS</div>',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  popupAnchor: [0, -16],
});

const urgenceAnchorIcon = L.divIcon({
  className: "audit-urgence-anchor",
  html:
    '<div style="width:26px;height:26px;border-radius:50%;background:#0d6efd;color:#fff;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.35)">URG</div>',
  iconSize: [26, 26],
  iconAnchor: [13, 13],
  popupAnchor: [0, -14],
});

const formatDateTime = (value) => {
  if (!value) return "N/A";
  try {
    return new Date(value).toLocaleString();
  } catch (_) {
    return "N/A";
  }
};

const normalizeOwner = (owner) => {
  if (!owner?._id) return null;
  return {
    _id: owner._id,
    fullname: owner.fullname || "-",
    email: owner.email || "-",
    identityNumber: owner.identityNumber || owner.ownerCin || null,
    lastKnownPositionLatitude: owner.lastKnownPositionLatitude,
    lastKnownPositionLongitude: owner.lastKnownPositionLongitude,
    lastKnownPositionAt: owner.lastKnownPositionAt || null,
    lastPositionSource: owner.lastPositionSource || "unknown",
  };
};

const Google = () => {
  const dashboard = useOutletContext();
  const { urgences, zones, loading } = dashboard;
  const visibleUrgences = (urgences || []).filter((u) => !u?.isDeleted);

  const [fadeOut, setFadeOut] = useState(false);
  const [auditTrack, setAuditTrack] = useState([]);
  const [auditUrgence, setAuditUrgence] = useState(null);
  const [owners, setOwners] = useState([]);
  const [ownersCache, setOwnersCache] = useState({});
  const [ownersLoading, setOwnersLoading] = useState(false);
  const [ownerPage, setOwnerPage] = useState(0);
  const [ownerTotalPages, setOwnerTotalPages] = useState(1);
  const [ownerTotalItems, setOwnerTotalItems] = useState(0);
  const [ownerSearchInput, setOwnerSearchInput] = useState("");
  const [ownerSearchTerm, setOwnerSearchTerm] = useState("");
  const [selectedOwnerId, setSelectedOwnerId] = useState("");
  const [requestNote, setRequestNote] = useState("");
  const [requestingPosition, setRequestingPosition] = useState(false);
  const [ownerAlert, setOwnerAlert] = useState({ variant: "", message: "" });
  const [ownerRealtimePositions, setOwnerRealtimePositions] = useState({});
  const [showLegend, setShowLegend] = useState(true);
  const [showOwnerLayer, setShowOwnerLayer] = useState(true);
  const [showTrackLayer, setShowTrackLayer] = useState(true);

  const mapRef = useRef(null);
  const markerRefs = useRef({});
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const selectedEmergencyId =
    location.state?.selectedEmergencyId ||
    location.state?.selectedEmergency?._id ||
    searchParams.get("id");

  useEffect(() => {
    if (!mapRef.current) return;
    setTimeout(() => {
      mapRef.current.invalidateSize();
    }, 120);
  }, [visibleUrgences]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const normalized = ownerSearchInput.trim();
      setOwnerPage(0);
      setOwnerSearchTerm(normalized);
    }, 280);
    return () => clearTimeout(timer);
  }, [ownerSearchInput]);

  useEffect(() => {
    let mounted = true;
    const loadOwners = async () => {
      setOwnersLoading(true);
      try {
        const res = await apiClient.get("/api/users/find-all", {
          params: {
            page: ownerPage,
            size: OWNER_PAGE_SIZE,
            role: "OWNER",
            status: "ACTIVE",
            search: ownerSearchTerm,
          },
        });

        if (!mounted) return;
        const rows = Array.isArray(res?.data?.data) ? res.data.data : [];
        const normalizedRows = rows.map(normalizeOwner).filter(Boolean);
        setOwners(normalizedRows);
        setOwnerTotalPages(Math.max(1, Number(res?.data?.totalPages) || 1));
        setOwnerTotalItems(Number(res?.data?.totalItems) || normalizedRows.length);

        setOwnersCache((prev) => {
          const next = { ...prev };
          normalizedRows.forEach((owner) => {
            next[owner._id] = owner;
          });
          return next;
        });

        if (!selectedOwnerId && normalizedRows[0]?._id) {
          setSelectedOwnerId(normalizedRows[0]._id);
        }
      } catch (err) {
        if (!mounted) return;
        setOwners([]);
        setOwnerTotalPages(1);
        setOwnerTotalItems(0);
        setOwnerAlert({
          variant: "danger",
          message: err?.response?.data?.message || "Chargement proprietaires impossible.",
        });
      } finally {
        if (mounted) setOwnersLoading(false);
      }
    };

    loadOwners();
    return () => {
      mounted = false;
    };
  }, [ownerPage, ownerSearchTerm, selectedOwnerId]);

  useEffect(() => {
    let mounted = true;
    if (!selectedOwnerId || ownersCache[selectedOwnerId]) return undefined;

    const loadSelectedOwner = async () => {
      try {
        const res = await apiClient.get(`/api/users/find/${selectedOwnerId}`);
        if (!mounted) return;
        const normalized = normalizeOwner(res?.data);
        if (!normalized) return;
        setOwnersCache((prev) => ({ ...prev, [normalized._id]: normalized }));
      } catch (_) {
        // ignore: owner may no longer be accessible
      }
    };

    loadSelectedOwner();
    return () => {
      mounted = false;
    };
  }, [selectedOwnerId, ownersCache]);

  useEffect(() => {
    if (!mapRef.current || visibleUrgences.length === 0 || !selectedEmergencyId) return;

    const urgence = visibleUrgences.find((u) => u._id === selectedEmergencyId);
    if (!urgence?.position) return;

    const { latitude, longitude } = urgence.position;
    const map = mapRef.current;
    map.flyTo([latitude, longitude], 12, { animate: true, duration: 0.75 });

    let retries = 0;
    const checkMarker = () => {
      const marker = markerRefs.current[selectedEmergencyId];
      if (marker) {
        setTimeout(() => marker.openPopup(), 140);
      } else if (retries < 40) {
        retries += 1;
        setTimeout(checkMarker, 50);
      }
    };
    checkMarker();
  }, [visibleUrgences, selectedEmergencyId]);

  useEffect(() => {
    if (!mapRef.current || !selectedEmergencyId || !auditUrgence?.position) return;
    const inVisibleList = visibleUrgences.some((u) => u._id === selectedEmergencyId);
    if (inVisibleList) return;
    mapRef.current.flyTo(
      [auditUrgence.position.latitude, auditUrgence.position.longitude],
      12,
      { animate: true, duration: 0.75 }
    );
  }, [auditUrgence, selectedEmergencyId, visibleUrgences]);

  useEffect(() => {
    let mounted = true;
    if (!selectedEmergencyId) {
      setAuditTrack([]);
      setAuditUrgence(null);
      return;
    }

    const fetchAuditTrack = async () => {
      try {
        const data = await urgencyService.getPatrolTrack(selectedEmergencyId);
        if (!mounted) return;
        setAuditTrack(Array.isArray(data?.points) ? data.points : []);
        setAuditUrgence(data?.urgence || null);
      } catch (_) {
        if (!mounted) return;
        setAuditTrack([]);
        setAuditUrgence(null);
      }
    };

    fetchAuditTrack();
    return () => {
      mounted = false;
    };
  }, [selectedEmergencyId]);

  useEffect(() => {
    const socket = SocketService.connect();
    const handleOwnerPositionUpdated = (payload) => {
      if (!payload?.ownerUserId || !payload?.position) return;

      const realtimePayload = {
        ...payload,
        receivedAt: new Date().toISOString(),
      };

      setOwnerRealtimePositions((prev) => ({
        ...prev,
        [payload.ownerUserId]: realtimePayload,
      }));

      setOwnersCache((prev) => {
        const current = prev[payload.ownerUserId] || {};
        return {
          ...prev,
          [payload.ownerUserId]: {
            ...current,
            _id: payload.ownerUserId,
            fullname: payload.ownerName || current.fullname || "-",
            email: payload.ownerEmail || current.email || "-",
            lastKnownPositionLatitude: payload.position.latitude,
            lastKnownPositionLongitude: payload.position.longitude,
            lastKnownPositionAt: payload.position.capturedAt || realtimePayload.receivedAt,
            lastPositionSource: payload.position.source || "socket",
          },
        };
      });

      if (selectedOwnerId && payload.ownerUserId === selectedOwnerId && mapRef.current) {
        const lat = Number(payload.position.latitude);
        const lng = Number(payload.position.longitude);
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
          mapRef.current.flyTo([lat, lng], 11, { animate: true, duration: 1.1 });
        }
      }

      setOwnerAlert({
        variant: "success",
        message: `Position recue pour ${payload.ownerName || payload.ownerEmail || payload.ownerUserId}.`,
      });
    };

    socket?.on("OWNER_POSITION_UPDATED", handleOwnerPositionUpdated);
    return () => {
      socket?.off("OWNER_POSITION_UPDATED", handleOwnerPositionUpdated);
    };
  }, [selectedOwnerId]);

  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;

    if (!loading) {
      setFadeOut(true);
      setTimeout(() => {
        map.invalidateSize();
        setFadeOut(false);
      }, 500);
    }

    const handleResize = () => map.invalidateSize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [loading]);

  const handleRequestOwnerPosition = async () => {
    if (!selectedOwnerId) {
      setOwnerAlert({ variant: "warning", message: "Selectionnez un proprietaire." });
      return;
    }
    setRequestingPosition(true);
    try {
      const res = await apiClient.patch(`/api/users/${selectedOwnerId}/request-owner-position`, {
        note: String(requestNote || "").trim(),
      });
      const socketEmitted = res?.data?.socketEmitted === true;
      setOwnerAlert({
        variant: "success",
        message: socketEmitted
          ? "Demande envoyee (owner en ligne)."
          : "Demande enregistree (owner offline, reprise auto a la reconnexion).",
      });
      setRequestNote("");
    } catch (err) {
      setOwnerAlert({
        variant: "danger",
        message: err?.response?.data?.message || "Echec demande de position.",
      });
    } finally {
      setRequestingPosition(false);
    }
  };

  const selectedOwner = selectedOwnerId ? ownersCache[selectedOwnerId] || null : null;
  const selectedOwnerLive = selectedOwner
    ? ownerRealtimePositions[selectedOwner._id] || null
    : null;

  const selectedOwnerLat = Number(
    selectedOwnerLive?.position?.latitude ?? selectedOwner?.lastKnownPositionLatitude
  );
  const selectedOwnerLng = Number(
    selectedOwnerLive?.position?.longitude ?? selectedOwner?.lastKnownPositionLongitude
  );
  const canCenterOnSelectedOwner =
    Number.isFinite(selectedOwnerLat) && Number.isFinite(selectedOwnerLng);
  const selectedOwnerCapturedAt =
    selectedOwnerLive?.position?.capturedAt ?? selectedOwner?.lastKnownPositionAt ?? null;
  const selectedOwnerStatus = selectedOwner
    ? selectedOwnerLive
      ? "LIVE"
      : canCenterOnSelectedOwner
      ? "LAST_KNOWN"
      : "NO_POSITION"
    : "NO_POSITION";

  const centerOnSelectedOwner = () => {
    if (!mapRef.current || !canCenterOnSelectedOwner) return;
    mapRef.current.flyTo([selectedOwnerLat, selectedOwnerLng], 11, {
      animate: true,
      duration: 1.05,
    });
  };

  const ownerMarkers = useMemo(() => {
    const liveMarkers = Object.values(ownerRealtimePositions)
      .filter((payload) => {
        const lat = Number(payload?.position?.latitude);
        const lng = Number(payload?.position?.longitude);
        return Number.isFinite(lat) && Number.isFinite(lng);
      })
      .sort((a, b) => {
        const ta = new Date(a?.position?.capturedAt || a?.receivedAt || 0).getTime();
        const tb = new Date(b?.position?.capturedAt || b?.receivedAt || 0).getTime();
        return tb - ta;
      })
      .slice(0, LIVE_MARKER_LIMIT)
      .map((payload) => {
        const owner = ownersCache[payload.ownerUserId] || {};
        return {
          id: payload.ownerUserId,
          fullname: payload.ownerName || owner.fullname || "-",
          email: payload.ownerEmail || owner.email || "-",
          lat: Number(payload.position.latitude),
          lng: Number(payload.position.longitude),
          capturedAt: payload.position.capturedAt || payload.receivedAt || null,
          source: payload.position.source || owner.lastPositionSource || "socket",
          isLive: true,
        };
      });

    if (selectedOwner?._id && canCenterOnSelectedOwner) {
      const alreadyExists = liveMarkers.some((m) => m.id === selectedOwner._id);
      if (!alreadyExists) {
        liveMarkers.push({
          id: selectedOwner._id,
          fullname: selectedOwner.fullname || "-",
          email: selectedOwner.email || "-",
          lat: selectedOwnerLat,
          lng: selectedOwnerLng,
          capturedAt: selectedOwnerCapturedAt,
          source: selectedOwner.lastPositionSource || "db",
          isLive: false,
        });
      }
    }

    return liveMarkers;
  }, [
    ownerRealtimePositions,
    ownersCache,
    selectedOwner,
    canCenterOnSelectedOwner,
    selectedOwnerLat,
    selectedOwnerLng,
    selectedOwnerCapturedAt,
  ]);

  const kpis = [
    { label: "Urgences visibles", value: visibleUrgences.length, tone: "danger" },
    { label: "Owners actifs", value: ownerTotalItems, tone: "primary" },
    { label: "Resultats filtre", value: owners.length, tone: "info" },
    { label: "Owners localises", value: ownerMarkers.length, tone: "success" },
  ];

  return (
    <Row>
      <Col sm="12">
        <Card className="map-card-shell">
          <Card.Header className="map-control-shell">
            <div className="map-control-title">
              <h4 className="card-title mb-1">Carte des urgences</h4>
              <small className="text-muted">
                Composant coeur metier: recherche owner, demande position, suivi carte.
              </small>
            </div>

            <div className="map-kpi-grid">
              {kpis.map((kpi) => (
                <div key={kpi.label} className={`map-kpi-chip tone-${kpi.tone}`}>
                  <span className="kpi-label">{kpi.label}</span>
                  <span className="kpi-value">{kpi.value}</span>
                </div>
              ))}
            </div>

            <div className="owner-request-panel">
              <div className="owner-search-row">
                <Form.Control
                  value={ownerSearchInput}
                  onChange={(e) => setOwnerSearchInput(e.target.value)}
                  placeholder="Recherche owner: nom, email, CIN"
                  className="owner-search-input"
                />
                <div className="owner-pagination">
                  <Button
                    variant="outline-secondary"
                    size="sm"
                    onClick={() => setOwnerPage((p) => Math.max(0, p - 1))}
                    disabled={ownersLoading || ownerPage === 0}
                  >
                    Prev
                  </Button>
                  <span>
                    Page {ownerPage + 1}/{ownerTotalPages}
                  </span>
                  <Button
                    variant="outline-secondary"
                    size="sm"
                    onClick={() => setOwnerPage((p) => p + 1)}
                    disabled={ownersLoading || ownerPage + 1 >= ownerTotalPages}
                  >
                    Next
                  </Button>
                </div>
              </div>

              <div className="owner-request-row">
                <Form.Select
                  value={selectedOwnerId}
                  disabled={ownersLoading || requestingPosition}
                  onChange={(e) => setSelectedOwnerId(e.target.value)}
                  className="owner-select"
                >
                  <option value="">Choisir proprietaire</option>
                  {owners.map((owner) => (
                    <option key={owner._id} value={owner._id}>
                      {owner.fullname} ({owner.email}
                      {owner.identityNumber ? ` - ${owner.identityNumber}` : ""})
                    </option>
                  ))}
                </Form.Select>

                <Form.Control
                  value={requestNote}
                  onChange={(e) => setRequestNote(e.target.value)}
                  placeholder="Note optionnelle"
                  disabled={requestingPosition}
                  className="owner-note-input"
                />

                <Button
                  variant="primary"
                  onClick={handleRequestOwnerPosition}
                  disabled={ownersLoading || requestingPosition || !selectedOwnerId}
                >
                  {requestingPosition ? "..." : "Demander position"}
                </Button>

                <Button
                  variant="outline-secondary"
                  onClick={centerOnSelectedOwner}
                  disabled={!canCenterOnSelectedOwner}
                >
                  Centrer
                </Button>
              </div>

              <div className="owner-meta-row">
                <Badge
                  className={`owner-status-badge status-${selectedOwnerStatus.toLowerCase()}`}
                >
                  {selectedOwnerStatus}
                </Badge>
                <span className="owner-meta-item">Owner: {selectedOwner?.fullname || "N/A"}</span>
                <span className="owner-meta-item">
                  Derniere position: {formatDateTime(selectedOwnerCapturedAt)}
                </span>
                {canCenterOnSelectedOwner && (
                  <span className="owner-meta-item">
                    {selectedOwnerLat.toFixed(5)}, {selectedOwnerLng.toFixed(5)}
                  </span>
                )}
                <span className="owner-meta-item">Resultats: {owners.length}</span>
              </div>

              <div className="map-layer-toggle-row">
                <Form.Check
                  type="switch"
                  id="toggle-owner-layer"
                  label="Afficher positions owners"
                  checked={showOwnerLayer}
                  onChange={(e) => setShowOwnerLayer(e.target.checked)}
                />
                <Form.Check
                  type="switch"
                  id="toggle-track-layer"
                  label="Afficher trajet audit"
                  checked={showTrackLayer}
                  onChange={(e) => setShowTrackLayer(e.target.checked)}
                />
              </div>

              {ownerAlert.message && (
                <Alert
                  variant={ownerAlert.variant || "info"}
                  className="mb-0 mt-2 py-2"
                  dismissible
                  onClose={() => setOwnerAlert({ variant: "", message: "" })}
                >
                  {ownerAlert.message}
                </Alert>
              )}
            </div>
          </Card.Header>

          <Card.Body className="map-body-shell">
            <MapContainer
              center={[36.96, 10.31]}
              zoom={6}
              className="dashboard-map-canvas"
              whenCreated={(mapInstance) => {
                mapRef.current = mapInstance;
              }}
            >
              <TileLayer
                attribution="&copy; OpenStreetMap"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              {!loading && <Zones zones={zones} />}

              {!loading && (
                <LocationMarkers
                  urgences={visibleUrgences}
                  markerRefs={markerRefs}
                  selectedEmergencyId={selectedEmergencyId}
                  onUpdateUrgence={dashboard.updateUrgence}
                  onCompleteUrgence={dashboard.completeUrgence}
                />
              )}

              {showTrackLayer && auditTrack.length >= 2 && (
                <Polyline
                  positions={auditTrack.map((p) => [p.lat, p.lng])}
                  pathOptions={{ color: "#111827", weight: 5, opacity: 0.75 }}
                />
              )}

              {showTrackLayer && auditTrack.length > 0 && (
                <Marker
                  position={[auditTrack[0].lat, auditTrack[0].lng]}
                  icon={L.divIcon({
                    className: "audit-marker-start",
                    html:
                      '<div style="background:#16a34a;color:white;border-radius:10px;padding:2px 6px;font-size:10px;">START</div>',
                  })}
                >
                  <Popup>Debut de trajet</Popup>
                </Marker>
              )}

              {showTrackLayer && auditTrack.length > 1 && (
                <Marker
                  position={[
                    auditTrack[auditTrack.length - 1].lat,
                    auditTrack[auditTrack.length - 1].lng,
                  ]}
                  icon={L.divIcon({
                    className: "audit-marker-end",
                    html:
                      '<div style="background:#dc2626;color:white;border-radius:10px;padding:2px 6px;font-size:10px;">END</div>',
                  })}
                >
                  <Popup>Fin de trajet</Popup>
                </Marker>
              )}

              {showTrackLayer && auditUrgence?.position && (
                <Marker
                  position={[auditUrgence.position.latitude, auditUrgence.position.longitude]}
                  icon={urgenceAnchorIcon}
                >
                  <Popup>Position de l urgence</Popup>
                </Marker>
              )}

              {showOwnerLayer &&
                ownerMarkers.map((owner) => (
                  <Marker
                    key={`owner-${owner.id}`}
                    position={[owner.lat, owner.lng]}
                    icon={ownerPositionIcon}
                  >
                    <Popup>
                      <div className="owner-popup-content">
                        <div>
                          <strong>{owner.fullname}</strong>
                        </div>
                        <div>{owner.email}</div>
                        <div>
                          {owner.lat.toFixed(5)}, {owner.lng.toFixed(5)}
                        </div>
                        <div>Source: {owner.source}</div>
                        <div>Capturee: {formatDateTime(owner.capturedAt)}</div>
                        <Badge
                          className={`owner-status-badge mt-2 status-${
                            owner.isLive ? "live" : "last_known"
                          }`}
                        >
                          {owner.isLive ? "LIVE" : "LAST_KNOWN"}
                        </Badge>
                      </div>
                    </Popup>
                  </Marker>
                ))}
            </MapContainer>

            <button
              type="button"
              className="legend-toggle-btn"
              onClick={() => setShowLegend((prev) => !prev)}
            >
              {showLegend ? "Masquer legende" : "Afficher legende"}
            </button>

            {showLegend && (
              <div className="map-floating-legend">
                <div className="legend-title">Legende</div>
                <div className="legend-item">
                  <span className="legend-dot dot-new" /> Urgence NEW
                </div>
                <div className="legend-item">
                  <span className="legend-dot dot-progress" /> Urgence IN_PROGRESS
                </div>
                <div className="legend-item">
                  <span className="legend-dot dot-semi" /> Urgence SEMI_VALIDATED
                </div>
                <div className="legend-item">
                  <span className="legend-dot dot-complete" /> Urgence COMPLETED
                </div>
                <div className="legend-subtitle">Type urgence</div>
                <div className="legend-item">
                  <span className="legend-chip">M</span> Medical
                </div>
                <div className="legend-item">
                  <span className="legend-chip">F</span> Fire
                </div>
                <div className="legend-item">
                  <span className="legend-chip">R</span> Rescue
                </div>
                <div className="legend-item">
                  <span className="legend-chip">O</span> Other
                </div>
                <div className="legend-item">
                  <span className="legend-dot dot-owner" /> Owner position
                </div>
              </div>
            )}

            {(loading || fadeOut) && (
              <div className={`loader-overlay ${!loading ? "fade-out" : ""}`}>
                <Spinner animation="border" variant="primary" />
                <span>Chargement des urgences et zones...</span>
              </div>
            )}
          </Card.Body>
        </Card>
      </Col>
    </Row>
  );
};

export default Google;
