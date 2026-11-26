const PAGE_MARGIN = 40;

const normalizeCell = (value) => {
  if (value === null || value === undefined || value === "") {
    return "—";
  }
  if (Array.isArray(value)) {
    return value.join(", ");
  }
  if (typeof value === "object") {
    return JSON.stringify(value);
  }
  return value;
};

const cellValue = (row, column) =>
  normalizeCell(column.format ? column.format(row) : row[column.key]);

const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const csvEscape = (value) => {
  const text = String(value ?? "");
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const sectionMatrix = (section) => [
  section.columns.map((column) => column.label),
  ...section.rows.map((row) =>
    section.columns.map((column) => cellValue(row, column)),
  ),
];

export function exportJson(data, filename) {
  downloadBlob(
    new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json;charset=utf-8;",
    }),
    filename,
  );
}

export function exportCsv(payload, filename) {
  const lines = [[payload.title]];

  (payload.meta ?? []).forEach(({ label, value }) => {
    lines.push([label, value]);
  });

  lines.push([]);

  (payload.sections ?? []).forEach((section) => {
    lines.push([section.title]);
    lines.push(...sectionMatrix(section));
    lines.push([]);
  });

  const csv = lines
    .map((line) => line.map(csvEscape).join(","))
    .join("\r\n");

  downloadBlob(
    new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" }),
    filename,
  );
}

const uniqueSheetName = (title, index) => {
  const cleaned = String(title ?? `Sheet ${index + 1}`)
    .replace(/[\\/?*[\]:]/g, " ")
    .trim()
    .slice(0, 28);

  return cleaned || `Sheet ${index + 1}`;
};

export async function exportExcel(payload, filename) {
  const XLSX = await import("xlsx");
  const workbook = XLSX.utils.book_new();

  const summaryRows = [
    ["Report", payload.title],
    ...(payload.meta ?? []).map(({ label, value }) => [label, value]),
  ];
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.aoa_to_sheet(summaryRows),
    "Summary",
  );

  (payload.sections ?? []).forEach((section, index) => {
    const sheet = XLSX.utils.aoa_to_sheet(sectionMatrix(section));
    sheet["!cols"] = section.columns.map((column) => ({
      wch: Math.max(14, String(column.label).length + 4),
    }));
    XLSX.utils.book_append_sheet(
      workbook,
      sheet,
      uniqueSheetName(section.title, index),
    );
  });

  XLSX.writeFile(workbook, filename);
}

const svgToPng = (svg) =>
  new Promise((resolve, reject) => {
    const rect = svg.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));

    const clone = svg.cloneNode(true);
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", width);
    clone.setAttribute("height", height);
    if (!clone.getAttribute("viewBox")) {
      clone.setAttribute("viewBox", `0 0 ${width} ${height}`);
    }

    const style = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "style",
    );
    style.textContent =
      "text{font-family:Helvetica,Arial,sans-serif;} .recharts-legend-item-text{font-family:Helvetica,Arial,sans-serif;}";
    clone.insertBefore(style, clone.firstChild);

    const svgString = new XMLSerializer().serializeToString(clone);
    const blob = new Blob([svgString], {
      type: "image/svg+xml;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const image = new Image();

    image.onload = () => {
      try {
        const scale = 2;
        const canvas = document.createElement("canvas");
        canvas.width = width * scale;
        canvas.height = height * scale;
        const context = canvas.getContext("2d");
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.scale(scale, scale);
        context.drawImage(image, 0, 0, width, height);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL("image/png"));
      } catch (error) {
        URL.revokeObjectURL(url);
        reject(error);
      }
    };

    image.onerror = (error) => {
      URL.revokeObjectURL(url);
      reject(error);
    };

    image.src = url;
  });

export async function captureChartImages() {
  const { default: html2canvas } = await import("html2canvas-pro");
  const cards = Array.from(
    document.querySelectorAll("[data-report-chart]"),
  );
  const images = [];

  for (const card of cards) {
    const hasChart = card.querySelector("svg.recharts-surface");
    if (!hasChart) continue;

    const title =
      card.getAttribute("data-chart-title") ||
      card.querySelector("h2")?.textContent?.trim() ||
      "Chart";

    try {
      const canvas = await html2canvas(card, {
        backgroundColor: "#ffffff",
        scale: 2,
        useCORS: true,
        logging: false,
        onclone: (clonedDocument) => {
          clonedDocument
            .querySelectorAll("[data-report-chart] button")
            .forEach((button) => button.remove());
          clonedDocument
            .querySelectorAll("[data-chart-header]")
            .forEach((header) => header.remove());
        },
      });
      images.push({ title, dataUrl: canvas.toDataURL("image/png") });
    } catch (error) {
      console.warn(`Could not capture chart "${title}"`, error);
      const svg = card.querySelector("svg");
      if (!svg) continue;
      try {
        images.push({ title, dataUrl: await svgToPng(svg) });
      } catch (fallbackError) {
        console.warn(`Could not capture chart SVG "${title}"`, fallbackError);
      }
    }
  }

  return images;
}

export async function exportPdf(payload, filename, { includeCharts = true } = {}) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const usableWidth = pageWidth - PAGE_MARGIN * 2;
  let cursorY = PAGE_MARGIN;

  const ensureSpace = (needed) => {
    if (cursorY + needed > pageHeight - PAGE_MARGIN) {
      doc.addPage();
      cursorY = PAGE_MARGIN;
    }
  };

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(30);
  const titleLines = doc.splitTextToSize(payload.title, usableWidth);
  titleLines.forEach((line) => {
    ensureSpace(24);
    doc.text(line, PAGE_MARGIN, cursorY);
    cursorY += 22;
  });
  cursorY += 4;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(110);
  (payload.meta ?? []).forEach(({ label, value }) => {
    const lines = doc.splitTextToSize(`${label}: ${value}`, usableWidth);
    lines.forEach((line) => {
      ensureSpace(14);
      doc.text(line, PAGE_MARGIN, cursorY);
      cursorY += 13;
    });
  });

  cursorY += 10;

  (payload.sections ?? []).forEach((section) => {
    if (!section.rows?.length) return;

    ensureSpace(50);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(30);
    doc.text(section.title, PAGE_MARGIN, cursorY);
    cursorY += 8;

    autoTable(doc, {
      startY: cursorY,
      head: [section.columns.map((column) => column.label)],
      body: section.rows.map((row) =>
        section.columns.map((column) => cellValue(row, column)),
      ),
      margin: { left: PAGE_MARGIN, right: PAGE_MARGIN },
      styles: {
        fontSize: 8,
        cellPadding: 4,
        overflow: "linebreak",
        textColor: [55, 65, 81],
      },
      headStyles: {
        fillColor: [249, 115, 22],
        textColor: [255, 255, 255],
        fontStyle: "bold",
      },
      alternateRowStyles: { fillColor: [255, 247, 237] },
      theme: "grid",
    });

    cursorY = (doc.lastAutoTable?.finalY ?? cursorY) + 22;
  });

  if (includeCharts) {
    const images = await captureChartImages();

    if (images.length > 0) {
      doc.addPage();
      cursorY = PAGE_MARGIN;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.setTextColor(30);
      doc.text("Charts", PAGE_MARGIN, cursorY);
      cursorY += 20;

      for (const chart of images) {
        const properties = doc.getImageProperties(chart.dataUrl);
        const imageWidth = usableWidth;
        const imageHeight = (properties.height / properties.width) * imageWidth;

        if (cursorY + imageHeight + 28 > pageHeight - PAGE_MARGIN) {
          doc.addPage();
          cursorY = PAGE_MARGIN;
        }

        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(55);
        doc.text(chart.title, PAGE_MARGIN, cursorY);
        cursorY += 8;

        doc.addImage(
          chart.dataUrl,
          "PNG",
          PAGE_MARGIN,
          cursorY,
          imageWidth,
          imageHeight,
        );
        cursorY += imageHeight + 20;
      }
    }
  }

  const totalPages = doc.getNumberOfPages();
  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(
      `Page ${page} of ${totalPages}`,
      pageWidth - PAGE_MARGIN,
      pageHeight - 16,
      { align: "right" },
    );
  }

  doc.save(filename);
}

export const timestampSuffix = () =>
  new Date().toISOString().slice(0, 10);

export const slugify = (value, fallback = "report") => {
  const slug = String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

  return slug || fallback;
};
