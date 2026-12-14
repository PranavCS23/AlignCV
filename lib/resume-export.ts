import { parseResumeForLayout, type FormattedResumeLine } from "@/lib/resume-format";
import type { jsPDF } from "jspdf";

const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const LEFT = 14;
const RIGHT = 14;
const TOP = 9.5;
const BOTTOM = 9.5;

function drawPdfAttempt(pdf: jsPDF, lines: FormattedResumeLine[], scale: number) {
  const width = PAGE_WIDTH - LEFT - RIGHT;
  const bodySize = 8.35 * scale;
  const bodyLeading = 3.45 * scale;
  let y = TOP;
  let pageCount = 1;

  const addPageIfNeeded = (height: number) => {
    if (y + height > PAGE_HEIGHT - BOTTOM) {
      pdf.addPage();
      pageCount += 1;
      y = TOP;
    }
  };
  const writeWrapped = (text: string, x: number, maxWidth: number, fontSize: number, leading: number, style: "normal" | "bold" | "italic" = "normal") => {
    pdf.setFont("helvetica", style);
    pdf.setFontSize(fontSize);
    const wrapped = pdf.splitTextToSize(text, maxWidth) as string[];
    for (const row of wrapped) {
      addPageIfNeeded(leading);
      pdf.text(row, x, y + 2.25 * scale);
      y += leading;
    }
  };

  const headerLines = lines.slice(0, 3);
  if (headerLines[0]) {
    pdf.setFont("helvetica", "bold"); pdf.setFontSize(15.2 * scale);
    pdf.text(headerLines[0].text, PAGE_WIDTH / 2, y + 2, { align: "center" });
    y += 6.4 * scale;
  }
  if (headerLines[1]) {
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(9.0 * scale);
    pdf.text(headerLines[1].text, PAGE_WIDTH / 2, y + 1, { align: "center" });
    y += 4.2 * scale;
  }
  if (headerLines[2]) {
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(7.8 * scale);
    const contact = pdf.splitTextToSize(headerLines[2].text, width) as string[];
    contact.forEach((row) => { pdf.text(row, PAGE_WIDTH / 2, y + 1, { align: "center" }); y += 3.0 * scale; });
  }
  y += 1.4 * scale;

  for (const item of lines.slice(3)) {
    if (item.kind === "section") {
      y += 1.1 * scale;
      addPageIfNeeded(4.8 * scale);
      pdf.setFont("helvetica", "bold"); pdf.setFontSize(9.0 * scale); pdf.setTextColor(25, 31, 29);
      pdf.text(item.text.toUpperCase(), LEFT, y + 2.4 * scale);
      y += 2.9 * scale;
      pdf.setDrawColor(35, 43, 40); pdf.setLineWidth(0.22); pdf.line(LEFT, y, PAGE_WIDTH - RIGHT, y);
      y += 1.7 * scale;
    } else if (item.kind === "role") {
      addPageIfNeeded(4 * scale);
      pdf.setFont("helvetica", "bold"); pdf.setFontSize(8.35 * scale); pdf.setTextColor(25, 31, 29);
      const dateWidth = item.date ? 38 : 0;
      const roleWidth = width - dateWidth - (item.date ? 2 : 0);
      const roleRows = pdf.splitTextToSize(item.text, roleWidth) as string[];
      if (item.date) pdf.text(item.date, PAGE_WIDTH - RIGHT, y + 2.3 * scale, { align: "right" });
      roleRows.forEach((row: string) => {
        addPageIfNeeded(bodyLeading);
        pdf.text(row, LEFT, y + 2.3 * scale);
        y += bodyLeading;
      });
    } else if (item.kind === "bullet") {
      const indent = 4.2 * scale;
      pdf.setFont("helvetica", "normal"); pdf.setFontSize(bodySize); pdf.setTextColor(31, 36, 34);
      const rows = pdf.splitTextToSize(item.text, width - indent) as string[];
      rows.forEach((row: string, index: number) => {
        addPageIfNeeded(bodyLeading);
        if (index === 0) pdf.text("•", LEFT + 0.8 * scale, y + 2.3 * scale);
        pdf.text(row, LEFT + indent, y + 2.3 * scale);
        y += bodyLeading;
      });
    } else {
      const italic = /^(course and self-study|selected coursework|note:)/i.test(item.text);
      writeWrapped(item.text, LEFT, width, bodySize, bodyLeading, italic ? "italic" : "normal");
    }
  }
  return pageCount;
}

export async function createResumePdf(resumeText: string) {
  const { default: jsPDF } = await import("jspdf");
  const lines = parseResumeForLayout(resumeText);
  let pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
  let pages = drawPdfAttempt(pdf, lines, 1);
  if (pages > 2) {
    pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
    pages = drawPdfAttempt(pdf, lines, 0.88);
  }
  if (pages > 2) {
    pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
    pages = drawPdfAttempt(pdf, lines, 0.78);
  }
  if (pages > 2) throw new Error("This resume contains too much content to fit legibly within two pages. Shorten the source content and try again.");
  pdf.save("aligncv-reviewed-resume.pdf");
  return pages;
}

export async function createResumeDocx(resumeText: string) {
  const { Document, Packer, Paragraph, TextRun, AlignmentType, BorderStyle } = await import("docx");
  const lines = parseResumeForLayout(resumeText);
  const children = lines.map((item) => {
    if (item.kind === "name") return new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [new TextRun({ text: item.text, bold: true, size: 30, font: "Arial" })] });
    if (item.kind === "title") return new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [new TextRun({ text: item.text, size: 19, font: "Arial" })] });
    if (item.kind === "contact") return new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 100 }, children: [new TextRun({ text: item.text, size: 15, color: "444444", font: "Arial" })] });
    if (item.kind === "section") return new Paragraph({ spacing: { before: 120, after: 45 }, border: { bottom: { color: "222222", space: 1, style: BorderStyle.SINGLE, size: 5 } }, children: [new TextRun({ text: item.text.toUpperCase(), bold: true, size: 18, font: "Arial" })] });
    if (item.kind === "role") return new Paragraph({ spacing: { before: 55, after: 15 }, children: [new TextRun({ text: item.text, bold: true, size: 16, font: "Arial" }), ...(item.date ? [new TextRun({ text: `    ${item.date}`, size: 15, font: "Arial" })] : [])] });
    if (item.kind === "bullet") return new Paragraph({ bullet: { level: 0 }, indent: { left: 260, hanging: 130 }, spacing: { after: 15, line: 220 }, children: [new TextRun({ text: item.text, size: 16, font: "Arial" })] });
    return new Paragraph({ spacing: { after: 20, line: 220 }, children: [new TextRun({ text: item.text, size: 16, font: "Arial", italics: /^(course and self-study|selected coursework|note:)/i.test(item.text) })] });
  });
  const doc = new Document({ sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 600, right: 720, bottom: 600, left: 720 } } }, children }] });
  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a"); anchor.href = url; anchor.download = "aligncv-reviewed-resume.docx"; anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
