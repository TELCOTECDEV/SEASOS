import React from "react";
import { Badge, Button, Card } from "react-bootstrap";

function resolveUrl(doc) {
  return doc?.url || doc?.fileUrl || doc?.path || doc?.filePath || null;
}

function resolveLabel(doc, index) {
  return doc?.originalName || doc?.filename || doc?.fileName || doc?.title || `Document ${index + 1}`;
}

function inferVariant(doc) {
  return (doc?.styleVariant || "").toLowerCase();
}

function inferType(doc) {
  const variant = inferVariant(doc);
  if (variant === "danger") return "pdf";
  if (variant === "info") return "image";
  if (variant === "warning") return "video";
  const mime = String(doc?.mimeType || "").toLowerCase();
  if (mime.includes("pdf")) return "pdf";
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  return "document";
}

function variantBadge(type) {
  if (type === "pdf") return "danger";
  if (type === "image") return "info";
  if (type === "video") return "warning";
  return "secondary";
}

export default function DocumentPreviewList({ docs = [] }) {
  if (!docs.length) {
    return <span className="text-muted">Aucun</span>;
  }

  return (
    <div className="d-flex flex-column gap-2">
      {docs.map((doc, idx) => {
        const url = resolveUrl(doc);
        const label = resolveLabel(doc, idx);
        const type = inferType(doc);
        const size = doc?.sizeHuman || "";

        return (
          <Card key={doc?._id || `${label}-${idx}`} className="shadow-sm">
            <Card.Body className="py-2 px-3 d-flex justify-content-between align-items-center gap-2">
              <div className="d-flex flex-column">
                <div className="d-flex align-items-center gap-2">
                  <Badge bg={variantBadge(type)}>{type.toUpperCase()}</Badge>
                  <span className="fw-semibold text-truncate" style={{ maxWidth: 260 }}>
                    {label}
                  </span>
                </div>
                <small className="text-muted">{size || "Taille inconnue"}</small>
              </div>
              {url ? (
                <Button size="sm" variant="outline-primary" onClick={() => window.open(url, "_blank", "noopener,noreferrer")}>
                  Preview
                </Button>
              ) : (
                <span className="text-muted small">URL indisponible</span>
              )}
            </Card.Body>
          </Card>
        );
      })}
    </div>
  );
}

