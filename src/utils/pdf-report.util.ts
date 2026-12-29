import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';

export const UNDIKA_RED = '#C8102E';
export const UNDIKA_DARK = '#1E293B';
export const UNDIKA_MUTED = '#64748B';
export const UNDIKA_BORDER = '#CBD5E1';
export const UNDIKA_BG_LIGHT = '#F8FAFC';

const BULAN_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const BULAN_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const TERBILANG_KECIL: Record<number, string> = {
  1: 'satu',
  2: 'dua',
  3: 'tiga',
  4: 'empat',
  5: 'lima',
  6: 'enam',
  7: 'tujuh',
  8: 'delapan',
  9: 'sembilan',
  10: 'sepuluh',
  11: 'sebelas',
  12: 'dua belas',
};

export function getLogoPath(): string | null {
  const candidates = [
    path.resolve(__dirname, '../assets/logo-undika.png'),
    path.resolve(process.cwd(), 'src/assets/logo-undika.png'),
    path.resolve(process.cwd(), 'dist/assets/logo-undika.png'),
    path.resolve(process.cwd(), 'frontend/public/logo-undika.png'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

export function getWibNow(): Date {
  return new Date(Date.now() + 7 * 60 * 60 * 1000);
}

export function getWibDateSlug(): string {
  return getWibNow().toISOString().slice(0, 10);
}

export function formatWibTimestamp(date: Date = new Date()): string {
  const wib = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const day = wib.getUTCDate();
  const month = BULAN_ID[wib.getUTCMonth()];
  const year = wib.getUTCFullYear();
  const hh = String(wib.getUTCHours()).padStart(2, '0');
  const mm = String(wib.getUTCMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}, ${hh}:${mm} WIB`;
}

export function formatTanggalIndonesia(input: string | Date | null = new Date()): string {
  if (!input) return '-';
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}/.test(input)) {
    const [y, m, d] = input.slice(0, 10).split('-').map(Number);
    if (y && m >= 1 && m <= 12 && d) {
      return `${d} ${BULAN_ID[m - 1]} ${y}`;
    }
  }
  const dt = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(dt.getTime())) return String(input);
  const wib = new Date(dt.getTime() + 7 * 60 * 60 * 1000);
  return `${wib.getUTCDate()} ${BULAN_ID[wib.getUTCMonth()]} ${wib.getUTCFullYear()}`;
}

export function formatTanggalSingkat(input?: string | Date | null): string {
  if (!input) return '-';
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}/.test(input)) {
    const [y, m, d] = input.slice(0, 10).split('-').map(Number);
    if (y && m >= 1 && m <= 12 && d) {
      return `${String(d).padStart(2, '0')} ${BULAN_SHORT_ID[m - 1]} ${y}`;
    }
  }
  const dt = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(dt.getTime())) return String(input);
  const wib = new Date(dt.getTime() + 7 * 60 * 60 * 1000);
  return `${String(wib.getUTCDate()).padStart(2, '0')} ${BULAN_SHORT_ID[wib.getUTCMonth()]} ${wib.getUTCFullYear()}`;
}

export function getAcademicSemesterCode(date: Date = new Date()): string {
  const wib = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const month = wib.getUTCMonth() + 1;
  const year = month === 1 ? wib.getUTCFullYear() - 1 : wib.getUTCFullYear();
  const sem = month >= 2 && month <= 7 ? 2 : 1;
  return `${String(year).slice(-2)}.${sem}`;
}

export function formatJamRange(jamMulai?: string | null, jamSelesai?: string | null): string {
  const start = jamMulai ? String(jamMulai).slice(0, 5) : '';
  const end = jamSelesai ? String(jamSelesai).slice(0, 5) : '';
  if (start && end) return `${start} - ${end}`;
  if (start) return start;
  return '-';
}

export function sanitizeText(value: unknown, fallback = '-'): string {
  if (value === null || value === undefined) return fallback;
  const text = String(value)
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/→/g, '->')
    .replace(/✓/g, 'Ya')
    .replace(/✗/g, 'Belum')
    .trim();
  return text.length > 0 ? text : fallback;
}

export function createPdfDocument(margin = 42): PDFKit.PDFDocument {
  return new PDFDocument({
    size: 'A4',
    margin,
    bufferPages: true,
  });
}

export function ensureSpace(doc: PDFKit.PDFDocument, neededHeight: number, bottomMargin = 58): boolean {
  if (doc.y + neededHeight > doc.page.height - bottomMargin) {
    doc.addPage();
    doc.x = doc.page.margins.left;
    return true;
  }
  return false;
}

export function drawReportHeader(
  doc: PDFKit.PDFDocument,
  options: {
    title: string;
    subtitle?: string;
    category?: string;
    printedBy?: string;
  }
) {
  const left = doc.page.margins.left;
  const right = doc.page.width - doc.page.margins.right;
  const width = right - left;
  const startY = doc.page.margins.top;
  const logoPath = getLogoPath();

  if (logoPath) {
    try {
      doc.image(logoPath, left, startY, { width: 118 });
    } catch {
      doc.fillColor(UNDIKA_RED).font('Helvetica-Bold').fontSize(15).text('UNIVERSITAS DINAMIKA', left, startY + 6);
    }
  } else {
    doc.fillColor(UNDIKA_RED).font('Helvetica-Bold').fontSize(15).text('UNIVERSITAS DINAMIKA', left, startY + 6);
  }

  const textX = left + 132;
  const textWidth = width - 132;

  doc
    .fillColor(UNDIKA_RED)
    .font('Helvetica-Bold')
    .fontSize(8)
    .text(sanitizeText(options.category || 'EARLY WARNING SYSTEM (EWS) • UNIVERSITAS DINAMIKA'), textX, startY, {
      width: textWidth,
      align: 'right',
    });

  doc
    .fillColor(UNDIKA_DARK)
    .font('Helvetica-Bold')
    .fontSize(13.5)
    .text(sanitizeText(options.title), textX, doc.y + 2, {
      width: textWidth,
      align: 'right',
    });

  if (options.subtitle) {
    doc
      .fillColor(UNDIKA_MUTED)
      .font('Helvetica')
      .fontSize(8.5)
      .text(sanitizeText(options.subtitle), textX, doc.y + 2, {
        width: textWidth,
        align: 'right',
      });
  }

  const metaLine = options.printedBy
    ? `Dicetak: ${formatWibTimestamp()} | Oleh: ${sanitizeText(options.printedBy)}`
    : `Dicetak: ${formatWibTimestamp()}`;
  doc
    .fillColor(UNDIKA_MUTED)
    .font('Helvetica')
    .fontSize(7.5)
    .text(metaLine, textX, doc.y + 2, {
      width: textWidth,
      align: 'right',
    });

  const lineY = Math.max(startY + 46, doc.y + 6);
  doc
    .moveTo(left, lineY)
    .lineTo(right, lineY)
    .strokeColor(UNDIKA_RED)
    .lineWidth(2)
    .stroke();

  doc.y = lineY + 12;
  doc.x = left;
}

export function drawSectionHeading(
  doc: PDFKit.PDFDocument,
  title: string,
  rightNote?: string,
  minSpaceAfter = 96
) {
  ensureSpace(doc, minSpaceAfter);
  const left = doc.page.margins.left;
  const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const y = doc.y + 8;

  const titleWidth = rightNote ? width - 165 : width - 12;
  doc.rect(left, y + 1, 3.5, 13).fill(UNDIKA_RED);
  doc
    .fillColor(UNDIKA_DARK)
    .font('Helvetica-Bold')
    .fontSize(10.5)
    .text(sanitizeText(title), left + 10, y + 1, { width: titleWidth });

  const titleEndY = doc.y;
  let noteEndY = titleEndY;

  if (rightNote) {
    doc
      .fillColor(UNDIKA_MUTED)
      .font('Helvetica')
      .fontSize(7.8)
      .text(sanitizeText(rightNote), left + width - 155, y + 2.5, {
        width: 155,
        align: 'right',
      });
    noteEndY = doc.y;
  }

  doc.y = Math.max(y + 19, titleEndY, noteEndY) + 5;
  doc.x = left;
}

export interface KpiCardItem {
  label: string;
  value: string | number;
  subtext?: string;
  accent?: string;
}

export function drawKpiRow(doc: PDFKit.PDFDocument, items: KpiCardItem[]) {
  if (items.length === 0) return;
  const left = doc.page.margins.left;
  const totalWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const gap = 8;
  const cardWidth = (totalWidth - gap * (items.length - 1)) / items.length;
  const cardHeight = 58;

  ensureSpace(doc, cardHeight + 12);
  const top = doc.y;

  items.forEach((item, idx) => {
    const x = left + idx * (cardWidth + gap);
    const accent = item.accent || UNDIKA_DARK;
    const innerWidth = cardWidth - 14;

    doc
      .roundedRect(x, top, cardWidth, cardHeight, 6)
      .fillAndStroke(UNDIKA_BG_LIGHT, '#E2E8F0');
    doc.rect(x, top, cardWidth, 3).fill(accent);

    doc
      .fillColor(UNDIKA_MUTED)
      .font('Helvetica-Bold')
      .fontSize(6.5)
      .text(sanitizeText(item.label).toUpperCase(), x + 7, top + 8, {
        width: innerWidth,
        height: 16,
        ellipsis: true,
      });

    doc
      .fillColor(accent)
      .font('Helvetica-Bold')
      .fontSize(13.5)
      .text(sanitizeText(item.value), x + 7, top + 25, {
        width: innerWidth,
        height: 16,
        ellipsis: true,
      });

    if (item.subtext) {
      doc
        .fillColor(UNDIKA_MUTED)
        .font('Helvetica')
        .fontSize(6.5)
        .text(sanitizeText(item.subtext), x + 7, top + 43, {
          width: innerWidth,
          height: 11,
          ellipsis: true,
        });
    }
  });

  doc.y = top + cardHeight + 10;
  doc.x = left;
}

export function drawKeyValueBox(
  doc: PDFKit.PDFDocument,
  rows: Array<[string, string]>,
  columnsCount: 1 | 2 = 2
) {
  if (rows.length === 0) return;
  const left = doc.page.margins.left;
  const totalWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const padX = 10;
  const padY = 8;

  if (columnsCount === 1) {
    let estHeight = padY * 2;
    doc.font('Helvetica').fontSize(8.5);
    rows.forEach(([, val]) => {
      estHeight += Math.max(14, doc.heightOfString(sanitizeText(val), { width: totalWidth - 150 }) + 4);
    });
    ensureSpace(doc, estHeight + 10);
    const boxY = doc.y;
    doc.roundedRect(left, boxY, totalWidth, estHeight, 6).fillAndStroke(UNDIKA_BG_LIGHT, '#E2E8F0');
    let curY = boxY + padY;
    rows.forEach(([label, val]) => {
      doc.fillColor(UNDIKA_MUTED).font('Helvetica-Bold').fontSize(8).text(sanitizeText(label), left + padX, curY, {
        width: 125,
      });
      doc.fillColor(UNDIKA_DARK).font('Helvetica').fontSize(8.5).text(sanitizeText(val), left + padX + 130, curY, {
        width: totalWidth - 150,
      });
      const h = Math.max(14, doc.heightOfString(sanitizeText(val), { width: totalWidth - 150 }) + 4);
      curY += h;
    });
    doc.y = boxY + estHeight + 10;
    doc.x = left;
    return;
  }

  const colWidth = (totalWidth - 20) / 2;
  const rowPairs: Array<[Array<string>, Array<string> | null]> = [];
  for (let i = 0; i < rows.length; i += 2) {
    rowPairs.push([rows[i], rows[i + 1] || null]);
  }

  doc.font('Helvetica').fontSize(8.2);
  const pairHeights = rowPairs.map(([a, b]) => {
    const hA = doc.heightOfString(sanitizeText(a[1]), { width: colWidth - 98 });
    const hB = b ? doc.heightOfString(sanitizeText(b[1]), { width: colWidth - 98 }) : 0;
    return Math.max(14, hA, hB) + 4;
  });
  const totalHeight = padY * 2 + pairHeights.reduce((sum, h) => sum + h, 0);

  ensureSpace(doc, totalHeight + 8);
  const boxY = doc.y;
  doc.roundedRect(left, boxY, totalWidth, totalHeight, 6).fillAndStroke(UNDIKA_BG_LIGHT, '#E2E8F0');

  let curY = boxY + padY;
  rowPairs.forEach(([a, b], idx) => {
    doc.fillColor(UNDIKA_MUTED).font('Helvetica-Bold').fontSize(7.8)
      .text(sanitizeText(a[0]), left + padX, curY, { width: 92 });
    doc.fillColor(UNDIKA_DARK).font('Helvetica').fontSize(8.2)
      .text(sanitizeText(a[1]), left + padX + 94, curY, { width: colWidth - 98 });

    if (b) {
      const rightColX = left + padX + colWidth + 10;
      doc.fillColor(UNDIKA_MUTED).font('Helvetica-Bold').fontSize(7.8)
        .text(sanitizeText(b[0]), rightColX, curY, { width: 92 });
      doc.fillColor(UNDIKA_DARK).font('Helvetica').fontSize(8.2)
        .text(sanitizeText(b[1]), rightColX + 94, curY, { width: colWidth - 98 });
    }
    curY += pairHeights[idx];
  });

  doc.y = boxY + totalHeight + 10;
  doc.x = left;
}

export interface PdfTableColumn {
  title: string;
  width: number;
  align?: 'left' | 'center' | 'right';
}

export function drawTable(
  doc: PDFKit.PDFDocument,
  columns: PdfTableColumn[],
  rows: string[][],
  options?: {
    emptyMessage?: string;
    headerFill?: string;
    headerTextColor?: string;
    fontSize?: number;
    minRowHeight?: number;
    boldFirstLineColumns?: number[];
  }
) {
  const left = doc.page.margins.left;
  const totalWidth = columns.reduce((sum, col) => sum + col.width, 0);
  const headerFill = options?.headerFill || '#FCE8EC';
  const headerTextColor = options?.headerTextColor || '#7F1023';
  const fontSize = options?.fontSize || 8;
  const minRowHeight = options?.minRowHeight || 26;
  const padX = 7;
  const padY = 6.5;
  const lineGap = 2.2;
  const boldCols = new Set(options?.boldFirstLineColumns || []);

  const getStatusColor = (text: string): string | null => {
    const firstLine = text.split('\n')[0].trim().toUpperCase();
    if (
      firstLine === 'MERAH' ||
      firstLine === 'GAGAL' ||
      firstLine === 'TERKUNCI' ||
      firstLine === 'BELUM' ||
      firstLine.startsWith('MENUNGGAK')
    ) {
      return UNDIKA_RED;
    }
    if (firstLine === 'KUNING' || firstLine === 'MENUNGGU' || firstLine === 'PROSES' || firstLine === 'FAILOVER') {
      return '#B45309';
    }
    if (
      firstLine === 'HIJAU' ||
      firstLine === 'SELESAI' ||
      firstLine === 'TERPENUHI' ||
      firstLine === 'SUDAH' ||
      firstLine === 'LUNAS' ||
      firstLine === 'BERHASIL' ||
      firstLine === 'TERKIRIM' ||
      firstLine === 'TERCATAT' ||
      firstLine === 'DITINDAKLANJUTI'
    ) {
      return '#047857';
    }
    return null;
  };

  const drawVerticalDividers = (yTop: number, height: number, color = '#E2E8F0') => {
    let xPos = left;
    doc.strokeColor(color).lineWidth(0.5);
    for (let i = 0; i < columns.length - 1; i++) {
      xPos += columns[i].width;
      doc.moveTo(xPos, yTop).lineTo(xPos, yTop + height).stroke();
    }
  };

  const drawHeader = () => {
    const top = doc.y;
    doc.font('Helvetica-Bold').fontSize(7.6);
    const headerTextHeights = columns.map((col) =>
      doc.heightOfString(sanitizeText(col.title), { width: col.width - padX * 2, lineGap: 1.5 })
    );
    const headerHeight = Math.max(25, Math.max(...headerTextHeights) + 12);

    doc.rect(left, top, totalWidth, headerHeight).fill(headerFill);
    doc.rect(left, top, totalWidth, headerHeight).strokeColor('#E2B4BE').lineWidth(0.6).stroke();
    drawVerticalDividers(top, headerHeight, '#F3CBD4');

    let colX = left;
    doc.fillColor(headerTextColor).font('Helvetica-Bold').fontSize(7.6);
    columns.forEach((col, idx) => {
      const textH = headerTextHeights[idx];
      const textY = top + Math.max(5, (headerHeight - textH) / 2);
      doc.text(sanitizeText(col.title), colX + padX, textY, {
        width: col.width - padX * 2,
        align: col.align || 'left',
        lineGap: 1.5,
      });
      colX += col.width;
    });

    doc.y = top + headerHeight;
    doc.x = left;
  };

  ensureSpace(doc, 60);
  drawHeader();

  if (rows.length === 0) {
    const top = doc.y;
    const emptyH = 28;
    doc.rect(left, top, totalWidth, emptyH).fillAndStroke('#FFFFFF', '#E2E8F0');
    doc
      .fillColor(UNDIKA_MUTED)
      .font('Helvetica')
      .fontSize(8.2)
      .text(sanitizeText(options?.emptyMessage || 'Tidak ada data.'), left + padX, top + 9, {
        width: totalWidth - padX * 2,
      });
    doc.y = top + emptyH + 10;
    doc.x = left;
    return;
  }

  rows.forEach((cells, rowIndex) => {
    doc.font('Helvetica').fontSize(fontSize);
    const cellHeights = columns.map((col, idx) =>
      doc.heightOfString(sanitizeText(cells[idx], '-'), {
        width: col.width - padX * 2,
        lineGap,
      })
    );
    const rowHeight = Math.max(minRowHeight, Math.max(...cellHeights) + padY * 2);

    if (doc.y + rowHeight > doc.page.height - 54) {
      doc.addPage();
      doc.x = left;
      drawHeader();
    }

    const rowTop = doc.y;
    const rowFill = rowIndex % 2 === 1 ? '#F8FAFC' : '#FFFFFF';
    doc.rect(left, rowTop, totalWidth, rowHeight).fill(rowFill);
    doc.rect(left, rowTop, totalWidth, rowHeight).strokeColor('#CBD5E1').lineWidth(0.55).stroke();
    drawVerticalDividers(rowTop, rowHeight, '#E2E8F0');

    let colX = left;
    columns.forEach((col, idx) => {
      const text = sanitizeText(cells[idx], '-');
      const innerWidth = col.width - padX * 2;
      const statusColor = getStatusColor(text);
      const isMultiLineBold = boldCols.has(idx) && text.includes('\n');

      if (isMultiLineBold) {
        const [firstLine, ...restLines] = text.split('\n');
        doc
          .fillColor(UNDIKA_DARK)
          .font('Helvetica-Bold')
          .fontSize(fontSize)
          .text(firstLine, colX + padX, rowTop + padY, {
            width: innerWidth,
            align: col.align || 'left',
            lineGap,
          });
        const firstH = doc.heightOfString(firstLine, { width: innerWidth, lineGap });
        doc
          .fillColor(UNDIKA_MUTED)
          .font('Helvetica')
          .fontSize(fontSize - 0.5)
          .text(restLines.join('\n'), colX + padX, rowTop + padY + firstH + 1.5, {
            width: innerWidth,
            align: col.align || 'left',
            lineGap,
          });
      } else if (statusColor) {
        const lines = text.split('\n');
        doc
          .fillColor(statusColor)
          .font('Helvetica-Bold')
          .fontSize(fontSize - 0.2)
          .text(lines[0], colX + padX, rowTop + padY, {
            width: innerWidth,
            align: col.align || 'left',
            lineGap,
          });
        if (lines.length > 1) {
          const firstH = doc.heightOfString(lines[0], { width: innerWidth, lineGap });
          doc
            .fillColor(UNDIKA_MUTED)
            .font('Helvetica')
            .fontSize(fontSize - 0.5)
            .text(lines.slice(1).join('\n'), colX + padX, rowTop + padY + firstH + 1.5, {
              width: innerWidth,
              align: col.align || 'left',
              lineGap,
            });
        }
      } else {
        doc
          .fillColor(UNDIKA_DARK)
          .font(boldCols.has(idx) ? 'Helvetica-Bold' : 'Helvetica')
          .fontSize(fontSize)
          .text(text, colX + padX, rowTop + padY, {
            width: innerWidth,
            align: col.align || 'left',
            lineGap,
          });
      }
      colX += col.width;
    });

    doc.y = rowTop + rowHeight;
    doc.x = left;
  });

  doc.y += 12;
  doc.x = left;
}

export function drawSignatureBlock(
  doc: PDFKit.PDFDocument,
  blocks: Array<{
    topText?: string;
    roleLabel: string;
    name?: string;
    idLabel?: string;
  }>
) {
  ensureSpace(doc, 102);
  const left = doc.page.margins.left;
  const totalWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const y = doc.y + 10;

  if (blocks.length === 1) {
    const b = blocks[0];
    const bx = left + totalWidth - 205;
    const bw = 205;
    doc.fillColor(UNDIKA_DARK).font('Helvetica').fontSize(8.8);
    if (b.topText) {
      doc.text(sanitizeText(b.topText), bx, y, { width: bw, align: 'center' });
    }
    doc.text(sanitizeText(b.roleLabel), bx, y + (b.topText ? 14 : 0), { width: bw, align: 'center' });
    const sigLineY = y + (b.topText ? 66 : 52);
    doc.text('__________________________________', bx, sigLineY, { width: bw, align: 'center' });
    if (b.name) {
      doc.font('Helvetica-Bold').text(sanitizeText(b.name), bx, sigLineY + 13, { width: bw, align: 'center' });
    }
    if (b.idLabel) {
      doc.font('Helvetica').fontSize(8).fillColor(UNDIKA_MUTED)
        .text(sanitizeText(b.idLabel), bx, sigLineY + 25, { width: bw, align: 'center' });
    }
    doc.y = sigLineY + 40;
    doc.x = left;
    return;
  }

  const bw = 210;
  const positions = [left + 10, left + totalWidth - bw - 10];
  blocks.slice(0, 2).forEach((b, idx) => {
    const bx = positions[idx];
    doc.fillColor(UNDIKA_DARK).font('Helvetica').fontSize(8.8);
    if (b.topText) {
      doc.text(sanitizeText(b.topText), bx, y, { width: bw, align: 'center' });
    }
    doc.text(sanitizeText(b.roleLabel), bx, y + 14, { width: bw, align: 'center' });
    const sigLineY = y + 66;
    doc.text('__________________________________', bx, sigLineY, { width: bw, align: 'center' });
    if (b.name) {
      doc.font('Helvetica-Bold').text(sanitizeText(b.name), bx, sigLineY + 13, { width: bw, align: 'center' });
    }
    if (b.idLabel) {
      doc.font('Helvetica').fontSize(8).fillColor(UNDIKA_MUTED)
        .text(sanitizeText(b.idLabel), bx, sigLineY + 25, { width: bw, align: 'center' });
    }
  });
  doc.y = y + 106;
  doc.x = left;
}

export function addPageFooters(doc: PDFKit.PDFDocument, leftLabel = 'Early Warning System (EWS) Universitas Dinamika') {
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    const left = doc.page.margins.left;
    const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const footerY = doc.page.height - 30;
    const oldBottom = doc.page.margins.bottom;
    doc.page.margins.bottom = 10;

    doc
      .moveTo(left, footerY - 6)
      .lineTo(left + width, footerY - 6)
      .strokeColor('#E2E8F0')
      .lineWidth(0.5)
      .stroke();

    doc
      .fillColor(UNDIKA_MUTED)
      .font('Helvetica')
      .fontSize(7.5)
      .text(sanitizeText(leftLabel), left, footerY, { width: width * 0.65, lineBreak: false });

    doc
      .fillColor(UNDIKA_DARK)
      .font('Helvetica')
      .fontSize(7.5)
      .text(`Halaman ${i - range.start + 1} dari ${range.count}`, left + width * 0.65, footerY, {
        width: width * 0.35,
        align: 'right',
        lineBreak: false,
      });

    doc.page.margins.bottom = oldBottom;
  }
}

export interface KartuBimbinganSession {
  tgl_bimbingan: string;
  jam_mulai?: string | null;
  jam_selesai?: string | null;
  topik: string;
  catatan?: string | null;
  milestone_diperbarui?: boolean | null;
  tahap_milestone?: string | null;
}

export interface KartuBimbinganData {
  nim: string;
  nama: string;
  prodi: string;
  angkatan: number | string;
  semester: number | string;
  judulTa: string;
  namaDosbing: string;
  nidnDosbing: string;
  bimbinganTerverifikasi: number;
  bimbinganMinimal: number;
  tahapAktif?: string | null;
  sessions: KartuBimbinganSession[];
}

/**
 * Merender formulir resmi KARTU BIMBINGAN TUGAS AKHIR Universitas Dinamika
 * yang diadaptasi dari template PPKP Universitas Dinamika dengan kolom sesuai aplikasi EWS
 * (tanpa kolom tanda tangan mahasiswa dan paraf dosen, dilengkapi jam mulai - jam selesai).
 */
export function renderKartuBimbinganPage(
  doc: PDFKit.PDFDocument,
  data: KartuBimbinganData,
  options?: { addPageFirst?: boolean }
) {
  if (options?.addPageFirst) {
    doc.addPage();
  }

  const left = doc.page.margins.left;
  const right = doc.page.width - doc.page.margins.right;
  const totalWidth = right - left;
  const startY = doc.page.margins.top;

  // 1. Header: Logo Universitas Dinamika (kiri) + SEMESTER TA XX.X (kanan)
  const logoPath = getLogoPath();
  if (logoPath) {
    try {
      doc.image(logoPath, left, startY, { width: 132 });
    } catch {
      doc.fillColor(UNDIKA_RED).font('Helvetica-Bold').fontSize(15).text('UNIVERSITAS DINAMIKA', left, startY + 8);
    }
  } else {
    doc.fillColor(UNDIKA_RED).font('Helvetica-Bold').fontSize(15).text('UNIVERSITAS DINAMIKA', left, startY + 8);
  }

  doc
    .fillColor(UNDIKA_RED)
    .font('Helvetica-Bold')
    .fontSize(10.5)
    .text(`SEMESTER TA ${getAcademicSemesterCode()}`, left + 200, startY + 10, {
      width: totalWidth - 200,
      align: 'right',
    });

  // 2. Judul Merah Bergaris Bawah (sesuai template Kartu Bimbingan)
  const titleY = startY + 46;
  const titleText = 'KARTU BIMBINGAN TUGAS AKHIR';
  doc
    .fillColor(UNDIKA_RED)
    .font('Helvetica-Bold')
    .fontSize(14)
    .text(titleText, left, titleY, { width: totalWidth, align: 'center' });

  const titleWidth = doc.widthOfString(titleText);
  const underlineX = left + (totalWidth - titleWidth) / 2;
  doc
    .moveTo(underlineX, titleY + 17)
    .lineTo(underlineX + titleWidth, titleY + 17)
    .strokeColor(UNDIKA_RED)
    .lineWidth(1.2)
    .stroke();

  // 3. Tabel Identitas Mahasiswa & Tugas Akhir (disesuaikan dengan kolom aplikasi EWS)
  const minSesi = Number(data.bimbinganMinimal || 8);
  const totalSesi = Math.max(Number(data.bimbinganTerverifikasi || 0), data.sessions.length);
  const statusSyarat = totalSesi >= minSesi ? 'MEMENUHI SYARAT' : `KURANG ${minSesi - totalSesi} SESI`;

  const metaRows: Array<[string, string]> = [
    ['Nama Mahasiswa', sanitizeText(data.nama).toUpperCase()],
    ['NIM', sanitizeText(data.nim).toUpperCase()],
    [
      'Program Studi',
      `${sanitizeText(data.prodi).toUpperCase()}  |  ANGKATAN ${sanitizeText(data.angkatan)} / SEMESTER ${sanitizeText(data.semester)}`,
    ],
    ['Judul Tugas Akhir', sanitizeText(data.judulTa).toUpperCase()],
    [
      'Dosen Pembimbing',
      `${sanitizeText(data.namaDosbing).toUpperCase()}${data.nidnDosbing && data.nidnDosbing !== '-' ? ` (NIDN: ${data.nidnDosbing})` : ''}`,
    ],
    [
      'Progres Bimbingan',
      `${totalSesi} DARI MINIMAL ${minSesi} SESI (${statusSyarat})  |  TAHAP AKTIF: ${sanitizeText(data.tahapAktif || 'PROPOSAL').toUpperCase()}`,
    ],
  ];

  const labelColW = 122;
  const valColW = totalWidth - labelColW;
  let curY = titleY + 28;

  metaRows.forEach(([label, value]) => {
    doc.font('Helvetica-Bold').fontSize(8.5);
    const labelH = doc.heightOfString(label, { width: labelColW - 12 });
    doc.font('Helvetica').fontSize(8.5);
    const valH = doc.heightOfString(value, { width: valColW - 12 });
    const rowH = Math.max(20, Math.max(labelH, valH) + 9);

    doc.rect(left, curY, labelColW, rowH).fillAndStroke('#F8FAFC', '#334155');
    doc.rect(left + labelColW, curY, valColW, rowH).fillAndStroke('#FFFFFF', '#334155');

    doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(8.5)
      .text(label, left + 6, curY + 5, { width: labelColW - 12 });
    doc.fillColor('#0F172A').font('Helvetica').fontSize(8.5)
      .text(value, left + labelColW + 6, curY + 5, { width: valColW - 12 });

    curY += rowH;
  });

  // 4. Judul Tabel Jadwal Bimbingan
  curY += 14;
  doc
    .fillColor('#0F172A')
    .font('Helvetica-Bold')
    .fontSize(10.5)
    .text('JADWAL BIMBINGAN', left, curY, { width: totalWidth, align: 'center' });
  curY += 18;

  // 5. Tabel Jadwal Bimbingan (tanpa kolom Tanda Tangan Mhs & Paraf Dosen)
  const cols = [
    { title: 'No', width: 28, align: 'center' as const },
    { title: 'Tanggal', width: 78, align: 'center' as const },
    { title: 'Jam\n(mulai - selesai)', width: 88, align: 'center' as const },
    { title: 'Materi Bimbingan & Catatan Revisi', width: 235, align: 'left' as const },
    { title: 'Update Milestone', width: 82, align: 'center' as const },
  ];

  const drawBimbinganTableHeader = (yPos: number) => {
    const headerH = 28;
    let xPos = left;
    cols.forEach((col) => {
      doc.rect(xPos, yPos, col.width, headerH).fillAndStroke('#FCE8EC', '#334155');
      doc
        .fillColor('#0F172A')
        .font('Helvetica-Bold')
        .fontSize(8)
        .text(col.title, xPos + 6, yPos + (col.title.includes('\n') ? 5 : 10), {
          width: col.width - 12,
          align: 'center',
          lineGap: 1.5,
        });
      xPos += col.width;
    });
    return yPos + headerH;
  };

  curY = drawBimbinganTableHeader(curY);

  const rowCount = Math.max(data.sessions.length, minSesi);
  for (let idx = 0; idx < rowCount; idx++) {
    const session = data.sessions[idx];
    let topikText = '';
    let catatanText = '';
    let milestoneText = '';
    let tanggalText = '';
    let jamText = '';

    if (session) {
      tanggalText = formatTanggalSingkat(session.tgl_bimbingan);
      jamText = formatJamRange(session.jam_mulai, session.jam_selesai);
      topikText = sanitizeText(session.topik, '-');
      catatanText = session.catatan ? sanitizeText(session.catatan, '') : '';
      milestoneText = session.milestone_diperbarui
        ? sanitizeText(session.tahap_milestone || 'Diperbarui')
        : '-';
    }

    const materiWidth = cols[3].width - 14;
    doc.font('Helvetica-Bold').fontSize(8);
    const topikH = topikText ? doc.heightOfString(topikText, { width: materiWidth, lineGap: 2 }) : 0;
    doc.font('Helvetica').fontSize(7.6);
    const catatanH = catatanText ? doc.heightOfString(`Catatan: ${catatanText}`, { width: materiWidth, lineGap: 2 }) : 0;
    const materiHeight = topikH + (catatanH > 0 ? catatanH + 3 : 0);
    const rowH = Math.max(28, materiHeight + 13);

    // Cek overflow halaman agar tidak bertabrakan dengan footer
    const bottomLimit = idx === rowCount - 1 ? doc.page.height - 155 : doc.page.height - 55;
    if (curY + rowH > bottomLimit) {
      doc.addPage();
      curY = doc.page.margins.top;
      doc
        .fillColor(UNDIKA_MUTED)
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .text(
          `KARTU BIMBINGAN TUGAS AKHIR (LANJUTAN) - ${sanitizeText(data.nama).toUpperCase()} (${sanitizeText(data.nim)})`,
          left,
          curY,
          { width: totalWidth }
        );
      curY += 16;
      curY = drawBimbinganTableHeader(curY);
    }

    const rowBg = idx % 2 === 1 ? '#FAFAFA' : '#FFFFFF';
    let xPos = left;
    cols.forEach((col, cIdx) => {
      doc.rect(xPos, curY, col.width, rowH).fillAndStroke(rowBg, '#334155');
      if (cIdx === 0) {
        doc
          .fillColor('#0F172A')
          .font('Helvetica-Bold')
          .fontSize(8)
          .text(String(idx + 1), xPos + 6, curY + 7, { width: col.width - 12, align: 'center' });
      } else if (cIdx === 1 && tanggalText) {
        doc
          .fillColor('#0F172A')
          .font('Helvetica')
          .fontSize(8)
          .text(tanggalText, xPos + 6, curY + 7, { width: col.width - 12, align: 'center' });
      } else if (cIdx === 2 && jamText) {
        doc
          .fillColor('#0F172A')
          .font('Helvetica')
          .fontSize(8)
          .text(jamText, xPos + 6, curY + 7, { width: col.width - 12, align: 'center' });
      } else if (cIdx === 3 && topikText) {
        doc
          .fillColor('#0F172A')
          .font('Helvetica-Bold')
          .fontSize(8)
          .text(topikText, xPos + 7, curY + 6.5, { width: materiWidth, lineGap: 2 });
        if (catatanText) {
          doc
            .fillColor('#475569')
            .font('Helvetica')
            .fontSize(7.6)
            .text(`Catatan: ${catatanText}`, xPos + 7, curY + 6.5 + topikH + 2.5, {
              width: materiWidth,
              lineGap: 2,
            });
        }
      } else if (cIdx === 4 && milestoneText) {
        doc
          .fillColor(milestoneText !== '-' ? '#047857' : '#64748B')
          .font(milestoneText !== '-' ? 'Helvetica-Bold' : 'Helvetica')
          .fontSize(8)
          .text(milestoneText, xPos + 6, curY + 7, { width: col.width - 12, align: 'center' });
      }
      xPos += col.width;
    });

    curY += rowH;
  }

  // 6. Catatan Merah (kiri) & Blok Persetujuan Dosen Pembimbing (kanan) sesuai template
  if (curY + 115 > doc.page.height - 42) {
    doc.addPage();
    curY = doc.page.margins.top + 8;
  } else {
    curY += 16;
  }

  const terbilang = TERBILANG_KECIL[minSesi] || String(minSesi);
  const noteWidth = 265;

  doc
    .fillColor(UNDIKA_RED)
    .font('Helvetica-Bold')
    .fontSize(8.2)
    .text('Catatan :', left, curY, { width: noteWidth });

  doc
    .fillColor(UNDIKA_RED)
    .font('Helvetica-Bold')
    .fontSize(8)
    .text(
      `Mahasiswa WAJIB memenuhi minimal ${minSesi} (${terbilang}) kali sesi bimbingan sesuai tabel yang disediakan di Kartu Bimbingan dengan Dosen Pembimbing, sebagai Prasyarat Daftar Ujian Tugas Akhir (BRL-05).`,
      left,
      curY + 12,
      { width: noteWidth, align: 'justify' }
    );

  doc
    .fillColor(UNDIKA_MUTED)
    .font('Helvetica')
    .fontSize(7.5)
    .text(
      `Ringkasan saat dicetak: ${totalSesi} dari ${minSesi} sesi terverifikasi (${statusSyarat}).`,
      left,
      curY + 62,
      { width: noteWidth }
    );

  const signX = left + totalWidth - 210;
  const signW = 210;
  doc
    .fillColor('#0F172A')
    .font('Helvetica')
    .fontSize(9)
    .text(`Surabaya, ${formatTanggalIndonesia()}`, signX, curY, { width: signW, align: 'center' })
    .text('Menyetujui,', signX, curY + 14, { width: signW, align: 'center' })
    .text('Dosen Pembimbing Tugas Akhir', signX, curY + 26, { width: signW, align: 'center' });

  doc
    .font('Helvetica')
    .text('__________________________________', signX, curY + 74, { width: signW, align: 'center' })
    .font('Helvetica-Bold')
    .text(sanitizeText(data.namaDosbing, 'Dosen Pembimbing'), signX, curY + 87, { width: signW, align: 'center' });

  if (data.nidnDosbing && data.nidnDosbing !== '-') {
    doc
      .font('Helvetica')
      .fontSize(8)
      .fillColor(UNDIKA_MUTED)
      .text(`NIDN. ${data.nidnDosbing}`, signX, curY + 99, { width: signW, align: 'center' });
  }

  doc.y = curY + 114;
  doc.x = left;
}
