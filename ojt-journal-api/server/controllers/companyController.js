const { get, run } = require('../database');
const ApiError = require('../utils/ApiError');
const { text, requireFields, emailValue } = require('../utils/validate');
const { requireStudent } = require('../utils/student');

async function findCompany(studentId) {
  return get(
    `SELECT c.*,
      s.supervisor_name, s.position AS supervisor_position,
      s.department AS supervisor_department, s.contact_number AS supervisor_contact,
      s.email AS supervisor_email
     FROM companies c
     LEFT JOIN supervisors s ON s.student_id = c.student_id
     WHERE c.student_id = ?`,
    [studentId]
  );
}

function readCompany(body) {
  requireFields(body, [['company_name', 'Company name']]);
  emailValue(body.supervisor_email, 'Supervisor email address');
  return {
    company_name: text(body.company_name),
    company_address: text(body.company_address) || null,
    company_background: text(body.company_background) || null,
    department: text(body.department) || null,
  };
}

async function saveSupervisor(studentId, body, companyName) {
  const supervisorName = text(body.supervisor_name);
  if (!supervisorName) return;

  const values = [
    supervisorName,
    text(body.supervisor_position) || text(body.position) || null,
    text(body.supervisor_department) || text(body.department) || null,
    text(body.supervisor_company_name) || companyName,
    text(body.supervisor_contact) || text(body.supervisor_contact_number) || null,
    emailValue(body.supervisor_email, 'Supervisor email address'),
    studentId,
  ];

  const existing = await get('SELECT id FROM supervisors WHERE student_id = ?', [studentId]);
  if (existing) {
    await run(
      `UPDATE supervisors SET supervisor_name = ?, position = ?, department = ?, company_name = ?,
       contact_number = ?, email = ?, updated_at = CURRENT_TIMESTAMP WHERE student_id = ?`,
      values
    );
  } else {
    await run(
      `INSERT INTO supervisors (supervisor_name, position, department, company_name,
       contact_number, email, student_id) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      values
    );
  }
}

async function getCompany(req, res) {
  const student = await requireStudent(req);
  res.json((await findCompany(student.id)) || null);
}

async function createCompany(req, res) {
  const student = await requireStudent(req);
  const existing = await get('SELECT id FROM companies WHERE student_id = ?', [student.id]);
  if (existing) {
    throw new ApiError('Company information already exists. Use edit to update it.', 409);
  }

  const company = readCompany(req.body);
  await run(
    `INSERT INTO companies (student_id, company_name, company_address, company_background, department)
     VALUES (?, ?, ?, ?, ?)`,
    [student.id, company.company_name, company.company_address, company.company_background, company.department]
  );
  await saveSupervisor(student.id, req.body, company.company_name);

  res.status(201).json(await findCompany(student.id));
}

async function updateCompany(req, res) {
  const student = await requireStudent(req);
  const existing = await get('SELECT id FROM companies WHERE student_id = ?', [student.id]);
  if (!existing) {
    throw new ApiError('Company information not found. Add the company first.', 404);
  }

  const company = readCompany(req.body);
  await run(
    `UPDATE companies SET company_name = ?, company_address = ?, company_background = ?,
     department = ?, updated_at = CURRENT_TIMESTAMP WHERE student_id = ?`,
    [company.company_name, company.company_address, company.company_background, company.department, student.id]
  );
  await saveSupervisor(student.id, req.body, company.company_name);

  res.json(await findCompany(student.id));
}

module.exports = { getCompany, createCompany, updateCompany };
