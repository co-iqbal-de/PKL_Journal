const WINE = [125, 36, 56];
const INK = [25, 25, 28];

/** Membuat PDF A4 dari model laporan yang sama dengan pratinjau. Library dimuat saat dibutuhkan. */
export async function savePdf(m) {
  const { jsPDF } = await import('jspdf');
  const autoTable = (await import('jspdf-autotable')).default;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210, H = 297, M = 18, usable = W - M * 2;
  let y = 20;

  doc.setTextColor(...INK);
  if (m.school) { doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.text(m.school, W / 2, y, { align: 'center' }); y += 6; }
  doc.setFont('helvetica', 'bold'); doc.setFontSize(15);
  doc.text(m.title, W / 2, y, { align: 'center' });
  y += 3;
  doc.setDrawColor(...WINE); doc.setLineWidth(0.8); doc.line(M, y, W - M, y);
  y += 6;

  autoTable(doc, {
    startY: y, theme: 'plain', margin: { left: M, right: M },
    styles: { fontSize: 9.5, cellPadding: { top: 0.8, bottom: 0.8, left: 0, right: 1 }, textColor: INK },
    columnStyles: { 0: { cellWidth: 42, fontStyle: 'bold' }, 1: { cellWidth: 4 } },
    body: m.identity.map(([k, v]) => [k, ':', v]),
  });
  y = doc.lastAutoTable.finalY + 6;

  let letter = 0;
  const heading = (text) => {
    if (y > H - 40) { doc.addPage(); y = 20; }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(...INK);
    doc.text(`${String.fromCharCode(65 + letter++)}. ${text}`, M, y);
    y += 3;
  };
  const table = (t, empty) => {
    const fixed = t.widths.filter(Boolean).reduce((a, b) => a + b, 0);
    const columnStyles = {};
    t.widths.forEach((w, i) => { columnStyles[i] = { cellWidth: w || usable - fixed }; });
    autoTable(doc, {
      startY: y, margin: { left: M, right: M, bottom: 20 }, theme: 'grid',
      head: [t.head], columnStyles,
      body: t.rows.length ? t.rows : [[{ content: empty, colSpan: t.head.length, styles: { halign: 'center', textColor: [110, 110, 110] } }]],
      styles: { fontSize: 8.5, cellPadding: 1.8, lineColor: [185, 185, 185], lineWidth: 0.2, textColor: INK, valign: 'top' },
      headStyles: { fillColor: [58, 58, 62], textColor: 255, fontStyle: 'bold' },
      showHead: 'everyPage',
    });
    y = doc.lastAutoTable.finalY + 7;
  };

  heading('Rekap Absensi');
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
  doc.text(m.summary.map(([s, n]) => `${s}: ${n} hari`).join(',  '), M, y + 2);
  y += 5;
  table(m.attendance, 'Tidak ada catatan absensi pada periode ini.');
  if (m.activities) { heading('Catatan Kegiatan'); table(m.activities, 'Tidak ada kegiatan pada periode ini.'); }

  if (y > H - 72) { doc.addPage(); y = 20; }
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
  doc.text(m.dateLine, W - M, y, { align: 'right' });
  y += 6;
  const colW = usable / m.signers.length;
  m.signers.forEach((s, i) => {
    const cx = M + colW * i + colW / 2;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
    doc.text(s.role, cx, y, { align: 'center' });
    doc.setFont('helvetica', 'bold');
    const name = s.name || '.............................';
    doc.text(name, cx, y + 28, { align: 'center', maxWidth: colW - 6 });
    const tw = Math.min(doc.getTextWidth(name), colW - 6);
    doc.setLineWidth(0.2); doc.setDrawColor(...INK); doc.line(cx - tw / 2, y + 29, cx + tw / 2, y + 29);
  });

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'italic'); doc.setFontSize(7.5); doc.setTextColor(120, 120, 120);
    doc.text(m.note, M, H - 10, { maxWidth: usable - 25 });
    doc.text(`Halaman ${i} dari ${pages}`, W - M, H - 10, { align: 'right' });
  }
  doc.save(m.filename);
}
