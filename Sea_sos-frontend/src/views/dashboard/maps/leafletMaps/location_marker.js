import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Modal, Button, Form } from "react-bootstrap";
import { Marker, Popup, Circle, useMap } from "react-leaflet";
import L from "leaflet";

import apiClient from "../../../../axios";
import urgencyService from "../../../../services/urgencyService";
import { success, errorAlert } from "../../../../services/alerts";
import "../../../../layouts/dashboard/default.css";

const TYPE_SYMBOL = {
  MEDICAL: "M",
  FIRE: "F",
  RESCUE: "R",
  OTHER: "O",
};

const normalizeType = (value) => {
  const type = String(value || "").trim().toUpperCase();
  return TYPE_SYMBOL[type] ? type : "OTHER";
};

const normalizeStatus = (value) => {
  const status = String(value || "").trim().toUpperCase();
  const allowed = ["NEW", "IN_PROGRESS", "SEMI_VALIDATED", "COMPLETED"];
  return allowed.includes(status) ? status : "NEW";
};

const groupUrgencesByPosition = (urgences) => {
  const byKey = new Map();
  const metaById = {};

  for (const urgence of urgences || []) {
    if (!urgence?.position || !urgence?._id) continue;
    const key = `${Number(urgence.position.latitude).toFixed(5)}:${Number(
      urgence.position.longitude
    ).toFixed(5)}`;
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key).push(String(urgence._id));
  }

  for (const ids of byKey.values()) {
    ids.forEach((id, index) => {
      metaById[id] = { index, total: ids.length };
    });
  }

  return metaById;
};

const getOffsetPosition = (lat, lng, groupMeta) => {
  const total = groupMeta?.total || 1;
  const index = groupMeta?.index || 0;
  if (total <= 1) return [lat, lng];

  const angle = (index / total) * Math.PI * 2;
  const ring = Math.floor(index / 8);
  const offsetMeters = 25 + ring * 12;
  const latOffset = (offsetMeters / 111320) * Math.sin(angle);
  const cosLat = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  const lngOffset = (offsetMeters / (111320 * cosLat)) * Math.cos(angle);

  return [lat + latOffset, lng + lngOffset];
};

const LocationMarkers = ({
  urgences = [],
  markerRefs,
  selectedEmergencyId,
  onUpdateUrgence,
}) => {
  const map = useMap();
  const [selectedUrgence, setSelectedUrgence] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [inspectors, setInspectors] = useState([]);
  const [selectedInspectorId, setSelectedInspectorId] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [processing, setProcessing] = useState(false);
  const iconCacheRef = useRef(new Map());
  const positionGroupMeta = useMemo(
    () => groupUrgencesByPosition(urgences),
    [urgences]
  );

  const hasInspectorNote = (urgence) =>
    Boolean(urgence?.description && String(urgence.description).trim());

  const getUrgenceIcon = useCallback((urgence, groupMeta) => {
    const status = normalizeStatus(urgence?.status);
    const type = normalizeType(urgence?.type);
    const symbol = status === "SEMI_VALIDATED" ? "?" : TYPE_SYMBOL[type];
    const index = groupMeta?.index || 0;
    const total = groupMeta?.total || 1;
    const cacheKey = `${status}|${type}|${index}|${total}`;
    const cached = iconCacheRef.current.get(cacheKey);
    if (cached) return cached;
    const duplicateBadge =
      total > 1
        ? `<span class="urgence-marker-count">${index + 1}/${total}</span>`
        : "";

    const icon = L.divIcon({
      className: "urgence-marker-wrapper",
      html: `<div class="urgence-marker status-${status.toLowerCase()} type-${type.toLowerCase()}"><span class="urgence-marker-symbol">${symbol}</span>${duplicateBadge}</div>`,
      iconSize: [36, 36],
      iconAnchor: [18, 18],
      popupAnchor: [0, -18],
    });
    iconCacheRef.current.set(cacheKey, icon);
    return icon;
  }, []);

  const getCircleColor = (status) => {
    switch (status) {
      case "SEMI_VALIDATED":
        return "#f59e0b";
      case "COMPLETED":
        return "#28a745";
      case "NEW":
        return "#dc3545";
      default:
        return "#0d6efd";
    }
  };

  const assignInspector = async () => {
    if (!selectedUrgence?._id) return;
    if (selectedUrgence.status === "COMPLETED") {
      errorAlert("Affectation impossible: urgence deja terminee.");
      return;
    }
    if (!selectedInspectorId) {
      errorAlert("Choisissez un inspecteur.");
      return;
    }
    if (selectedUrgence.assignedInspector?._id === selectedInspectorId) {
      errorAlert("Cet inspecteur est deja affecte.");
      return;
    }
    if (!window.confirm("Confirmer l'affectation de l'inspecteur ?")) return;

    setAssigning(true);
    try {
      const result = await urgencyService.assignToInspector(
        selectedUrgence._id,
        selectedInspectorId
      );
      const updated = result?.urgence;
      if (updated) {
        setSelectedUrgence(updated);
        onUpdateUrgence?.(updated);
      }
      success(result?.message || "Inspecteur affecte.");
    } catch (err) {
      errorAlert(err?.response?.data?.message || "Echec affectation inspecteur.");
    } finally {
      setAssigning(false);
    }
  };

  const treatUrgence = async (urgence) => {
    if (!urgence?.assignedInspector?._id) {
      errorAlert("Affectez d'abord un inspecteur avant traitement.");
      return;
    }
    if (!window.confirm("Confirmer le passage en IN_PROGRESS ?")) return;

    setProcessing(true);
    try {
      const res = await apiClient.patch(`/api/urgences/update/${urgence._id}`, {
        status: "IN_PROGRESS",
      });
      onUpdateUrgence?.(res.data);
      setShowDetails(false);
      success("Urgence mise en cours de traitement.");
    } catch (err) {
      errorAlert(err?.response?.data?.message || "Echec mise a jour urgence.");
    } finally {
      setProcessing(false);
    }
  };


  useEffect(() => {
    if (!selectedEmergencyId) return;
    let attempts = 0;
    let cancelled = false;
    let timerId;

    const checkMarker = () => {
      if (cancelled) return;
      const marker = markerRefs.current[selectedEmergencyId];
      if (marker) {
        const urgence = urgences.find((u) => u._id === selectedEmergencyId);
        if (urgence?.position) {
          marker.openPopup();
          map.setView(
            [urgence.position.latitude, urgence.position.longitude],
            12,
            { animate: true }
          );
        }
      } else {
        attempts += 1;
        if (attempts < 30) {
          timerId = setTimeout(checkMarker, 50);
        }
      }
    };

    checkMarker();
    return () => {
      cancelled = true;
      if (timerId) clearTimeout(timerId);
    };
  }, [selectedEmergencyId, urgences, markerRefs, map]);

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

  useEffect(() => {
    if (!selectedUrgence) {
      setSelectedInspectorId("");
      return;
    }
    setSelectedInspectorId(selectedUrgence.assignedInspector?._id || "");
  }, [selectedUrgence]);

  const canTreat =
    selectedUrgence?.status === "NEW" &&
    Boolean(selectedUrgence?.assignedInspector?._id);

  return (
    <>
      {urgences.map((u) => {
        if (!u.position) return null;
        const groupMeta = positionGroupMeta[String(u._id)] || { index: 0, total: 1 };
        const position = getOffsetPosition(
          u.position.latitude,
          u.position.longitude,
          groupMeta
        );
        const anchorPosition = [u.position.latitude, u.position.longitude];

        return (
          <Marker
            className="marker-fade"
            key={u._id}
            position={position}
            icon={getUrgenceIcon(u, groupMeta)}
            eventHandlers={{
              click: () => {
                setSelectedUrgence(u);
                setShowDetails(true);
                map.flyTo(anchorPosition, 9, { duration: 1 });
              },
            }}
            ref={(ref) => {
              if (ref) markerRefs.current[u._id] = ref;
            }}
          >
            <Popup className="popup-collapsed">
              <div className="popup-header">
                <span
                  className="popup-toggle"
                  onClick={(e) => {
                    const popup = e.target.closest(".leaflet-popup");
                    popup?.classList.toggle("popup-expanded");
                    popup?.classList.toggle("popup-collapsed");
                  }}
                >
                  Details
                </span>
                <div>
                  <span className={`popup-title badge badge-status ${u.type}`}>
                    {u.type}
                  </span>
                </div>
              </div>

              <div className="popup-badges">
                <span className={`badge badge-status ${u.status}`}>{u.status}</span>
              </div>
              {groupMeta.total > 1 && (
                <div className="popup-badges">
                  <span className="badge badge-status ZONE">
                    Position partagee {groupMeta.index + 1}/{groupMeta.total}
                  </span>
                </div>
              )}
              <div className="popup-badges">
                <span className="badge badge-status ZONE">{u.zone}</span>
              </div>
              <div className="popup-body">
                <div className="popup-row">
                  <span className="popup-label">Telephone</span>
                  <span>{u.num_tel || "N/A"}</span>
                </div>
                <div className="popup-row">
                  <span className="popup-label">Coordonnees</span>
                  <span>
                    {u.position.latitude.toFixed(2)}, {u.position.longitude.toFixed(2)}
                  </span>
                </div>
                {hasInspectorNote(u) && (
                  <div className="popup-row">
                    <span className="popup-label">Note inspecteur</span>
                    <span style={{ fontWeight: 700, color: "#92400e" }}>
                      {u.description}
                    </span>
                  </div>
                )}
              </div>
            </Popup>
            <Circle
              center={anchorPosition}
              radius={4000}
              pathOptions={{
                color: getCircleColor(u.status),
                fillOpacity: 0.2,
              }}
            />
          </Marker>
        );
      })}

      <Modal show={showDetails} onHide={() => setShowDetails(false)} centered size="lg">
        <Modal.Header closeButton className="bg-primary text-white">
          <Modal.Title>Details de l'urgence</Modal.Title>
        </Modal.Header>

        {selectedUrgence && (
          <Modal.Body>
            <div className="mb-4 p-3 border rounded bg-light informations">
              <h6 className="text-uppercase text-muted mb-3">Informations generales</h6>

              <div className="row mb-2 info-row">
                <div className="col-4 fw-bold info-label">Zone</div>
                <div className="col-8 info-value">{selectedUrgence.zone || "N/A"}</div>
              </div>

              <div className="row mb-2 info-row">
                <div className="col-4 fw-bold info-label">Type</div>
                <div className="col-8 info-value">
                  <span className={`badge badge-status ${selectedUrgence.type}`}>
                    {selectedUrgence.type}
                  </span>
                </div>
              </div>

              <div className="row mb-2 info-row">
                <div className="col-4 fw-bold info-label">Telephone</div>
                <div className="col-8 info-value">{selectedUrgence.num_tel}</div>
              </div>

              <div className="row mb-2 info-row">
                <div className="col-4 fw-bold info-label">Statut</div>
                <div className="col-8 info-value">
                  <span className={`badge badge-status ${selectedUrgence.status}`}>
                    {selectedUrgence.status}
                  </span>
                </div>
              </div>

              <div className="row mb-2 info-row">
                <div className="col-4 fw-bold info-label">Inspecteur affecte</div>
                <div className="col-8 info-value">
                  {selectedUrgence.assignedInspector?.fullname || "Aucun"}
                </div>
              </div>

              {hasInspectorNote(selectedUrgence) && (
                <div className="row mb-2 info-row">
                  <div className="col-4 fw-bold info-label">Note inspecteur</div>
                  <div className="col-8 info-value">
                    <div className="p-2 border rounded" style={{ background: "#fff7ed", color: "#92400e", fontWeight: 600 }}>
                      {selectedUrgence.description}
                    </div>
                  </div>
                </div>
              )}

              <div className="row mb-2 info-row">
                <div className="col-4 fw-bold info-label">Affectation</div>
                <div className="col-8 info-value">
                  <div className="d-flex gap-2">
                    <Form.Select
                      size="sm"
                      value={selectedInspectorId}
                      onChange={(e) => setSelectedInspectorId(e.target.value)}
                    >
                      <option value="">Choisir inspecteur</option>
                      {inspectors.map((ins) => (
                        <option key={ins._id} value={ins._id}>
                          {ins.fullname} ({ins.email})
                        </option>
                      ))}
                    </Form.Select>
                    <Button
                      variant="warning"
                      size="sm"
                      disabled={
                        assigning ||
                        processing ||
                        selectedUrgence.status === "COMPLETED" ||
                        selectedUrgence.status === "SEMI_VALIDATED"
                      }
                      onClick={assignInspector}
                    >
                      {assigning ? "..." : "Affecter"}
                    </Button>
                  </div>
                  {!selectedUrgence.assignedInspector?._id && (
                    <small className="text-danger">
                      Affectation obligatoire avant traitement.
                    </small>
                  )}
                </div>
              </div>
            </div>
          </Modal.Body>
        )}

        <Modal.Footer>
          {selectedUrgence?.status === "NEW" && (
            <Button
              variant="primary"
              disabled={!canTreat || processing}
              onClick={() => treatUrgence(selectedUrgence)}
            >
              Traiter l'urgence
            </Button>
          )}

          {selectedUrgence?.status === "IN_PROGRESS" && (
            <Button variant="outline-secondary" disabled>
              En attente validation inspecteur (SEMI_VALIDATED)
            </Button>
          )}

          <Button variant="secondary" onClick={() => setShowDetails(false)}>
            Fermer
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
};

export default LocationMarkers;






