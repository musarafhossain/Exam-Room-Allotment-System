// Builds a printable (Save as PDF) HTML document for the invigilators' duty roster.
// Kept free of React/MUI so it can be unit tested in isolation.

export interface DutyRosterDate {
  date: string; // YYYY-MM-DD
  shift1Start: string; // HH:mm
  shift1End: string;
  shift2Start: string;
  shift2End: string;
}

export interface DutyRosterTeacher {
  name: string;
  slNo?: number; // rank; lower comes first, teachers without one go last
  isExamCommittee?: boolean;
  assignments: { shift1: boolean; shift2: boolean }[];
}

export interface DutyRosterHeader {
  logo?: string; // data URL (optional)
  collegeName: string;
  rosterTitle: string;
  partSubjectPaper: string;
  subjectPapers: string;
  dateLabel: string;
  shift1Label: string;
  shift2Label: string;
  shift1Time: string; // overrides the date's shift-1 time when non-empty
  shift2Time: string;
  includeVic: boolean;
  vicLabel: string;
  ecLabel: string;
  minRows: number;
  skipEmptyShifts: boolean;
}

export const defaultDutyRosterHeader: DutyRosterHeader = {
  logo: '',
  collegeName: 'COOCH BEHAR COLLEGE',
  rosterTitle:
    "Invigilators' Duty Roster for 4YUG ALL ODD (REGULAR) Semesters (MAJOR & MINOR) TEST Examinations, AS 2026-27.",
  partSubjectPaper: '',
  subjectPapers: '',
  dateLabel: "Date (Nov- Dec' 2026)",
  shift1Label: 'MORNING',
  shift2Label: 'AFTERNOON',
  shift1Time: '',
  shift2Time: '',
  includeVic: true,
  vicLabel: 'VENUE-IN-CHARGE',
  ecLabel: 'EC',
  minRows: 30,
  skipEmptyShifts: true,
};

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const escapeHtml = (value: string) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** "2026-12-01" -> "01-12-2026 (Tuesday)" */
export const formatRosterDate = (date: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((date || '').trim());
  if (!m) return date || '';
  const [, y, mo, d] = m;
  const weekday = WEEKDAYS[new Date(Date.UTC(+y, +mo - 1, +d)).getUTCDay()];
  return `${d}-${mo}-${y} (${weekday})`;
};

/** "13:00" -> "1:00 PM", "10:00" -> "10:00 AM" */
export const formatTime12h = (time: string) => {
  const m = /^(\d{1,2}):(\d{2})/.exec((time || '').trim());
  if (!m) return time || '';
  const h = +m[1];
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m[2]} ${suffix}`;
};

/** Sort comparator: ascending SL No, teachers without an SL No last (ties keep their order). */
export const compareBySlNo = (a: { slNo?: number }, b: { slNo?: number }) => {
  if (!a.slNo || !b.slNo) return (a.slNo ? 0 : 1) - (b.slNo ? 0 : 1);
  return a.slNo - b.slNo;
};

export interface DutyRosterPage {
  date: string;
  shiftNo: 1 | 2;
  shiftLabel: string;
  timeText: string;
  teachers: { name: string; isExamCommittee: boolean }[];
}

/** One page per (date, shift) listing the teachers assigned to that shift. */
export const buildDutyRosterPages = (
  dates: DutyRosterDate[],
  teachers: DutyRosterTeacher[],
  header: DutyRosterHeader,
  selectedDates?: string[]
): DutyRosterPage[] => {
  const pages: DutyRosterPage[] = [];

  dates.forEach((d, dateIdx) => {
    if (!d.date) return;
    if (selectedDates && !selectedDates.includes(d.date)) return;

    ([1, 2] as const).forEach((shiftNo) => {
      const key = shiftNo === 1 ? 'shift1' : 'shift2';
      const assigned = teachers
        .filter((t) => t.name && t.name.trim() !== '' && t.assignments?.[dateIdx]?.[key])
        .sort(compareBySlNo)
        .map((t) => ({ name: t.name.trim(), isExamCommittee: !!t.isExamCommittee }));

      if (header.skipEmptyShifts && assigned.length === 0) return;

      const override = shiftNo === 1 ? header.shift1Time : header.shift2Time;
      const start = shiftNo === 1 ? d.shift1Start : d.shift2Start;
      const end = shiftNo === 1 ? d.shift1End : d.shift2End;

      pages.push({
        date: d.date,
        shiftNo,
        shiftLabel: shiftNo === 1 ? header.shift1Label : header.shift2Label,
        timeText: override?.trim() ? override.trim() : `${formatTime12h(start)} - ${formatTime12h(end)}`,
        teachers: assigned,
      });
    });
  });

  return pages;
};

const renderPage = (page: DutyRosterPage, header: DutyRosterHeader) => {
  const bodyRows: string[] = [];
  let serial = 0;

  if (header.includeVic) {
    serial += 1;
    bodyRows.push(
      `<tr><td class="c">${serial}</td><td class="b">${escapeHtml(header.vicLabel)}</td><td class="c">1</td><td class="c b">VIC</td><td></td></tr>`
    );
  }

  page.teachers.forEach((t) => {
    serial += 1;
    bodyRows.push(
      `<tr><td class="c">${serial}</td><td>${escapeHtml(t.name)}</td><td class="c">1</td><td class="c b">${
        t.isExamCommittee ? escapeHtml(header.ecLabel) : ''
      }</td><td></td></tr>`
    );
  });

  const minRows = Math.max(0, Math.floor(Number(header.minRows) || 0));
  while (serial < minRows) {
    serial += 1;
    bodyRows.push(`<tr><td class="c">${serial}</td><td></td><td></td><td></td><td></td></tr>`);
  }

  const logo = header.logo ? `<img class="logo" src="${escapeHtml(header.logo)}" alt="logo" />` : '';
  // Logo sits on the left; an equal-width empty cell on the right keeps the college name centred.
  const side = (content: string) => (logo ? `<div class="lh-side">${content}</div>` : '');
  const timeText = `${escapeHtml(page.timeText)}${page.shiftLabel ? ` | ${escapeHtml(page.shiftLabel)}` : ''}`;

  return `
<section class="page">
  <div class="head">
    <div class="lh">
      ${side(logo)}
      <div class="lh-main">
        <div class="college">${escapeHtml(header.collegeName)}</div>
        <div class="title">${escapeHtml(header.rosterTitle)}</div>
      </div>
      ${side('')}
    </div>
    <div class="rule"></div>
    <div class="meta">
      <div class="l">
        <div><span class="k">Part, Subject, Paper:</span> ${escapeHtml(header.partSubjectPaper)}</div>
        <div><span class="k">SUBJECT/PAPERS:</span> ${escapeHtml(header.subjectPapers)}</div>
      </div>
      <div class="r">
        <div><span class="k">${escapeHtml(header.dateLabel)}:</span> <b>${escapeHtml(formatRosterDate(page.date))}</b></div>
        <div><span class="k">Time duration:</span> <b>${timeText}</b></div>
      </div>
    </div>
  </div>
  <table class="grid">
    <thead>
      <tr><th style="width:7%">#</th><th>V-I-C/Invigilators: &darr;</th><th style="width:10%">DUTY</th><th style="width:18%">ROOM NO. ALLOTTED</th><th style="width:25%">Signature</th></tr>
    </thead>
    <tbody>${bodyRows.join('')}</tbody>
  </table>
</section>`;
};

export const buildDutyRosterHtml = (pages: DutyRosterPage[], header: DutyRosterHeader, docTitle = 'Duty Roster') => `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeHtml(docTitle)}</title>
<style>
  @page { size: A4 portrait; margin: 8mm 12mm; }
  * { box-sizing: border-box; }
  body { font-family: Calibri, "Segoe UI", Arial, Helvetica, sans-serif; color: #000; margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .page { page-break-after: always; break-after: page; }
  .page:last-child { page-break-after: auto; break-after: auto; }
  .head { margin-bottom: 8px; padding: 8px 10px 6px; background: #eef3fa; border-bottom: 6px double #000; }
  .lh { display: flex; align-items: center; gap: 10px; }
  .lh-side { flex: 0 0 80px; display: flex; align-items: center; justify-content: flex-start; }
  .logo { max-height: 72px; max-width: 80px; display: block; }
  .lh-main { flex: 1; text-align: center; }
  .college { font-size: 28px; font-weight: 800; letter-spacing: 2px; text-transform: uppercase; line-height: 1.15; }
  .title { font-size: 14.5px; font-weight: 600; margin-top: 3px; line-height: 1.3; }
  .rule { margin: 6px 0 5px; }
  .meta { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; font-size: 15px; line-height: 1.45; }
  .meta .l { text-align: left; }
  .meta .r { text-align: right; }
  .meta .k { font-weight: 600; }
  table { width: 100%; border-collapse: collapse; }
  td, th { border: 1px solid #000; padding: 3px 7px; font-size: 15px; }
  .grid th { background: #e6e6e6; font-size: 14px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.3px; white-space: nowrap; }
  .grid td { height: 25px; }
  .c { text-align: center; }
  .b { font-weight: bold; }
</style>
</head>
<body>
${pages.map((p) => renderPage(p, header)).join('\n')}
</body>
</html>`;
