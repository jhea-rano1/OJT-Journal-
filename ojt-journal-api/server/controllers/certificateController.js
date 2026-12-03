const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const { get } = require('../database');
const ApiError = require('../utils/ApiError');
const { requireStudent } = require('../utils/student');
const { getRequirementStatus } = require('../utils/requirements');

const NAVY = '#172B3A';
const GRAY = '#64716F';
const TEXT = '#172B3A';
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function formatDate(value) {
  if (!value) return 'N/A';
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return value;
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

function formatHours(value) {
  return Number(value || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

async function generateCertificate(req, res) {
  const student = await requireStudent(req);
  const requirements = await getRequirementStatus(student);

  if (!requirements.allMet) {
    throw new ApiError('The OJT requirements have not been completed yet. The certificate cannot be generated.', 403);
  }
  if (requirements.completionStatus !== 'completed') {
    throw new ApiError('OJT completion has not been authorized. Mark the OJT as completed first.', 403);
  }

  const company = await get('SELECT * FROM companies WHERE student_id = ?', [student.id]);
  const supervisor = await get('SELECT * FROM supervisors WHERE student_id = ?', [student.id]);

  const doc = new PDFDocument({
    size: 'A4',
    layout: 'landscape',
    margins: { top: 30, bottom: 30, left: 40, right: 40 },
    info: {
      Title: 'OJT Certificate of Completion',
      Author: 'OJT Journal Management System',
      Subject: `${student.full_name} - On-the-Job Training Completion`,
    },
  });

  const safeStudentId = String(student.student_id || 'student').replace(/[^a-z0-9-_]/gi, '_');
  const disposition = req.query.download === '1' ? 'attachment' : 'inline';
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `${disposition}; filename="OJT-Certificate-${safeStudentId}.pdf"`
  );

  doc.pipe(res);

  const width = doc.page.width;
  const height = doc.page.height;
  const contentWidth = width - 120;

  doc.rect(0, 0, width, height).fill('#F3F0E8');
  doc.fillColor(TEXT);
  doc.rect(26, 26, width - 52, height - 52).lineWidth(3).stroke(NAVY);
  doc.rect(34, 34, width - 68, height - 68).lineWidth(0.8).stroke('#B9B7AD');

  let cursorY = 50;
  if (student.school_logo) {
    const logoPath = path.join(__dirname, '..', student.school_logo);
    if (fs.existsSync(logoPath)) {
      try {
        doc.image(logoPath, width / 2 - 28, cursorY, { fit: [56, 56] });
        cursorY += 62;
      } catch (error) {
        cursorY += 4;
      }
    }
  }

  doc
    .font('Helvetica-Bold')
    .fontSize(11)
    .fillColor(GRAY)
    .text((student.school_name || 'SCHOOL NAME').toUpperCase(), 60, cursorY, {
      width: contentWidth,
      align: 'center',
      characterSpacing: 1.5,
    });

  doc
    .font('Helvetica-Bold')
    .fontSize(30)
    .fillColor(NAVY)
    .text('CERTIFICATE OF COMPLETION', 60, doc.y + 8, {
      width: contentWidth,
      align: 'center',
    });

  doc
    .font('Helvetica')
    .fontSize(12)
    .fillColor(GRAY)
    .text('ON-THE-JOB TRAINING PROGRAM', 60, doc.y + 4, {
      width: contentWidth,
      align: 'center',
      characterSpacing: 2,
    });

  const dividerY = doc.y + 10;
  doc.moveTo(width / 2 - 110, dividerY).lineTo(width / 2 + 110, dividerY).lineWidth(1.2).stroke(NAVY);

  doc
    .font('Helvetica')
    .fontSize(12)
    .fillColor(TEXT)
    .text('This is to certify that', 60, dividerY + 14, {
      width: contentWidth,
      align: 'center',
    });

  doc
    .font('Helvetica-Bold')
    .fontSize(26)
    .fillColor(NAVY)
    .text(String(student.full_name || '').toUpperCase(), 60, doc.y + 6, {
      width: contentWidth,
      align: 'center',
    });

  const details = [
    student.student_id ? `Student ID: ${student.student_id}` : null,
    student.course ? `Course: ${student.course}` : null,
    student.year_level ? `Year Level: ${student.year_level}` : null,
  ].filter(Boolean).join('   |   ');

  doc
    .font('Helvetica')
    .fontSize(10.5)
    .fillColor(GRAY)
    .text(details, 60, doc.y + 4, { width: contentWidth, align: 'center' });

  doc
    .font('Helvetica')
    .fontSize(11.5)
    .fillColor(TEXT)
    .text(
      'has successfully completed the required On-the-Job Training program at',
      60,
      doc.y + 12,
      { width: contentWidth, align: 'center' }
    );

  doc
    .font('Helvetica-Bold')
    .fontSize(16)
    .fillColor(NAVY)
    .text(company ? company.company_name : 'Company Name', 60, doc.y + 5, {
      width: contentWidth,
      align: 'center',
    });

  if (company && company.company_address) {
    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor(GRAY)
      .text(company.company_address, 60, doc.y + 2, {
        width: contentWidth,
        align: 'center',
      });
  }

  const trainingEnd = student.ojt_end_date || requirements.completionDate;
  const trainingStart = student.ojt_start_date;
  const periodText = trainingStart || trainingEnd
    ? `from ${formatDate(trainingStart)} to ${formatDate(trainingEnd)}`
    : 'during the approved training period';

  doc
    .font('Helvetica')
    .fontSize(11.5)
    .fillColor(TEXT)
    .text(
      `rendering a total of ${formatHours(requirements.completedHours)} training hours ${periodText}.`,
      60,
      doc.y + 8,
      { width: contentWidth, align: 'center' }
    );

  if (supervisor) {
    const position = supervisor.position ? `, ${supervisor.position}` : '';
    doc
      .font('Helvetica')
      .fontSize(10.5)
      .fillColor(GRAY)
      .text(
        `Supervised by ${supervisor.supervisor_name}${position}`,
        60,
        doc.y + 6,
        { width: contentWidth, align: 'center' }
      );
  }

  const issueDate = new Date().toISOString().slice(0, 10);
  doc
    .font('Helvetica')
    .fontSize(10.5)
    .fillColor(GRAY)
    .text(`Issued this ${formatDate(issueDate)}.`, 60, doc.y + 4, {
      width: contentWidth,
      align: 'center',
    });

  const sealX = width / 2;
  const sealY = 398;
  const gold = '#B18443';
  doc.circle(sealX, sealY, 38).lineWidth(1.8).stroke(gold);
  doc.circle(sealX, sealY, 32).lineWidth(0.7).stroke(gold);
  doc
    .font('Helvetica-Bold')
    .fontSize(15)
    .fillColor(gold)
    .text('OJT', sealX - 30, sealY - 21, { width: 60, align: 'center' });
  doc
    .font('Helvetica-Bold')
    .fontSize(6.5)
    .fillColor(gold)
    .text('COMPLETED', sealX - 30, sealY + 1, { width: 60, align: 'center', characterSpacing: 0.6 });
  doc
    .font('Helvetica')
    .fontSize(5.5)
    .fillColor(gold)
    .text('VERIFIED', sealX - 30, sealY + 12, { width: 60, align: 'center', characterSpacing: 0.5 });

  const signatureY = 470;
  const leftLineStart = 95;
  const leftLineEnd = 350;
  const rightLineStart = width - 350;
  const rightLineEnd = width - 95;

  doc.moveTo(leftLineStart, signatureY).lineTo(leftLineEnd, signatureY).lineWidth(1).stroke(TEXT);
  doc.moveTo(rightLineStart, signatureY).lineTo(rightLineEnd, signatureY).lineWidth(1).stroke(TEXT);

  doc
    .font('Helvetica-Bold')
    .fontSize(10)
    .fillColor(TEXT)
    .text(student.school_name || 'School Representative', leftLineStart, signatureY + 5, {
      width: leftLineEnd - leftLineStart,
      align: 'center',
    });
  doc
    .font('Helvetica')
    .fontSize(9)
    .fillColor(GRAY)
    .text('OJT Coordinator / School Representative', leftLineStart, signatureY + 20, {
      width: leftLineEnd - leftLineStart,
      align: 'center',
    });

  doc
    .font('Helvetica-Bold')
    .fontSize(10)
    .fillColor(TEXT)
    .text(supervisor ? supervisor.supervisor_name : 'Company Supervisor', rightLineStart, signatureY + 5, {
      width: rightLineEnd - rightLineStart,
      align: 'center',
    });
  doc
    .font('Helvetica')
    .fontSize(9)
    .fillColor(GRAY)
    .text(
      [supervisor && supervisor.position, company && company.company_name]
        .filter(Boolean)
        .join(' - ') || 'Company Supervisor',
      rightLineStart,
      signatureY + 20,
      { width: rightLineEnd - rightLineStart, align: 'center' }
    );

  const certificateNumber = `OJT-${String(student.student_id || student.id).toUpperCase()}-${issueDate.replace(/-/g, '')}`;
  doc
    .font('Helvetica')
    .fontSize(8)
    .fillColor(GRAY)
    .text(`Certificate No: ${certificateNumber}`, 50, height - 54, { align: 'left' });

  doc
    .font('Helvetica')
    .fontSize(8)
    .fillColor(GRAY)
    .text(
      'Generated by the OJT JOURNAL: Internship Management Portal',
      width / 2 - 150,
      height - 54,
      { width: 300, align: 'center' }
    );

  doc.end();
}

module.exports = { generateCertificate };
