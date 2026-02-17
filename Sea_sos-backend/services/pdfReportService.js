const PDFDocument = require("pdfkit");

class PdfReportService {
  startPdfResponse(res, { filename, title, subtitle, reference, generatedAt }) {
    const safeFilename = filename || "report.pdf";
    const now = generatedAt || new Date();

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename=${safeFilename}`);

    const doc = new PDFDocument({ margin: 44, size: "A4" });
    doc.pipe(res);

    const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const top = doc.y;

    doc
      .save()
      .rect(doc.page.margins.left, top, pageWidth, 30)
      .fill("#0B3C5D")
      .restore();

    doc.fillColor("#FFFFFF").fontSize(13).font("Helvetica-Bold");
    doc.text("Sea SOS Maritime - Ministere de l'Interieur", doc.page.margins.left + 10, top + 9, {
      width: pageWidth - 20,
      align: "left",
    });

    doc.moveDown(2.3);
    doc.fillColor("#0B3C5D").font("Helvetica-Bold").fontSize(18).text(title || "Rapport", {
      align: "left",
    });

    if (subtitle) {
      doc.moveDown(0.2);
      doc.fillColor("#3D4F63").font("Helvetica").fontSize(11).text(subtitle, { align: "left" });
    }

    doc.moveDown(0.45);
    doc.fillColor("#3D4F63").font("Helvetica").fontSize(10);
    if (reference) {
      doc.text(`Reference: ${reference}`);
    }
    doc.text(`Date: ${now.toLocaleString("fr-FR")}`);

    doc.moveDown(0.6);
    doc
      .save()
      .moveTo(doc.page.margins.left, doc.y)
      .lineTo(doc.page.width - doc.page.margins.right, doc.y)
      .lineWidth(1)
      .stroke("#D7DEE7")
      .restore();
    doc.moveDown(0.6);

    return doc;
  }

  drawSectionTitle(doc, title) {
    doc.moveDown(0.2);
    doc.fillColor("#0B3C5D").font("Helvetica-Bold").fontSize(12).text(String(title || "").trim());
    doc.moveDown(0.4);
  }

  drawKeyValueRows(doc, rows = []) {
    for (const row of rows) {
      const key = row?.[0] ?? "";
      const value = row?.[1] ?? "";
      doc.fillColor("#233142").font("Helvetica-Bold").fontSize(10).text(`${key}: `, { continued: true });
      doc.fillColor("#3D4F63").font("Helvetica").fontSize(10).text(this._safeText(value));
    }
    doc.moveDown(0.4);
  }

  drawTable(doc, { columns = [], rows = [] }) {
    if (!columns.length) return;

    const startX = doc.page.margins.left;
    const endX = doc.page.width - doc.page.margins.right;
    const availableWidth = endX - startX;
    const sum = columns.reduce((acc, c) => acc + (c.width || 1), 0);
    const widths = columns.map((c) => (availableWidth * (c.width || 1)) / sum);
    const rowHeight = 19;

    const drawHeader = () => {
      let x = startX;
      const y = doc.y;
      doc
        .save()
        .rect(startX, y, availableWidth, rowHeight)
        .fill("#0B3C5D")
        .restore();
      columns.forEach((column, idx) => {
        const width = widths[idx];
        doc.fillColor("#FFFFFF").font("Helvetica-Bold").fontSize(9).text(column.label || "", x + 4, y + 6, {
          width: width - 8,
          align: "left",
        });
        x += width;
      });
      doc.y = y + rowHeight;
    };

    const ensureSpace = (heightNeeded) => {
      const bottomY = doc.page.height - doc.page.margins.bottom;
      if (doc.y + heightNeeded <= bottomY) return;
      doc.addPage();
      drawHeader();
    };

    drawHeader();

    rows.forEach((row, rowIndex) => {
      ensureSpace(rowHeight);
      const y = doc.y;
      const bg = rowIndex % 2 === 0 ? "#F6F8FB" : "#FFFFFF";
      doc.save().rect(startX, y, availableWidth, rowHeight).fill(bg).restore();

      let x = startX;
      columns.forEach((column, idx) => {
        const width = widths[idx];
        const rawValue = row?.[column.key];
        const cellText = this._truncate(this._safeText(rawValue), column.maxChars || 28);
        doc.fillColor("#1F2D3D").font("Helvetica").fontSize(9).text(cellText, x + 4, y + 6, {
          width: width - 8,
          align: "left",
        });
        x += width;
      });
      doc
        .save()
        .rect(startX, y, availableWidth, rowHeight)
        .lineWidth(0.3)
        .stroke("#DDE3EC")
        .restore();
      doc.y = y + rowHeight;
    });
  }

  _safeText(value) {
    if (value === null || value === undefined) return "N/A";
    return String(value);
  }

  _truncate(value, maxChars) {
    const text = String(value || "");
    if (text.length <= maxChars) return text;
    return `${text.slice(0, Math.max(0, maxChars - 3))}...`;
  }
}

module.exports = new PdfReportService();

