const { Parser } = require("json2csv");
const pdfReportService = require("../services/pdfReportService");

exports.exportCSV = async (res, data) => {
  const fields = [
    { label: "Type", value: "type" },
    { label: "Statut", value: "status" },
    { label: "Zone", value: "zone" },
    { label: "Telephone", value: "num_tel" },
    { label: "Latitude", value: (row) => row.position?.latitude ?? "" },
    { label: "Longitude", value: (row) => row.position?.longitude ?? "" },
    { label: "Description", value: "description" },
    { label: "Date de creation", value: (row) => new Date(row.createdAt).toLocaleString("fr-FR") },
  ];

  const parser = new Parser({ fields });
  const csv = parser.parse(data || []);

  res.header("Content-Type", "text/csv");
  res.attachment("urgences.csv");
  res.send("\uFEFF" + csv);
};

exports.exportPDF = async (res, data) => {
  const now = new Date();
  const rows = (data || []).map((u, idx) => ({
    idx: idx + 1,
    type: u.type || "N/A",
    status: u.status || "N/A",
    zone: u.zone || "N/A",
    phone: u.num_tel || "-",
    createdAt: u.createdAt ? new Date(u.createdAt).toLocaleString("fr-FR") : "N/A",
  }));

  const doc = pdfReportService.startPdfResponse(res, {
    filename: "urgences.pdf",
    title: "Historique des urgences",
    subtitle: "Rapport dashboard - export",
    reference: `URG-${now.getFullYear()}-${String(rows.length).padStart(4, "0")}`,
    generatedAt: now,
  });

  pdfReportService.drawSectionTitle(doc, "Synthese");
  pdfReportService.drawKeyValueRows(doc, [["Total urgences", rows.length]]);

  pdfReportService.drawSectionTitle(doc, "Details");
  pdfReportService.drawTable(doc, {
    columns: [
      { key: "idx", label: "#", width: 0.7, maxChars: 5 },
      { key: "type", label: "Type", width: 1.4, maxChars: 14 },
      { key: "status", label: "Statut", width: 1.6, maxChars: 16 },
      { key: "zone", label: "Zone", width: 2.0, maxChars: 24 },
      { key: "phone", label: "Telephone", width: 1.5, maxChars: 14 },
      { key: "createdAt", label: "Date", width: 2.2, maxChars: 22 },
    ],
    rows,
  });

  doc.end();
};
