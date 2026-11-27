const { get, run } = require('../database');
const ApiError = require('../utils/ApiError');
const { text, requireFields, emailValue } = require('../utils/validate');
const { requireStudent } = require('../utils/student');

function readSupervisor(body) {
  requireFields(body, [['supervisor_name', 'Supervisor name']]);
  return {
    supervisor_name: text(body.supervisor_name),
    position: text(body.position) || null,
    department: text(body.department) || null,
    company_name: text(body.company_name) || null,
    contact_number: text(body.contact_number) || null,
    email: emailValue(body.email, 'Supervisor email address'),
  };
}

async function getSupervisor(req, res) {
  const student = await requireStudent(req);
  const supervisor = await get('SELECT * FROM supervisors WHERE student_id = ?', [student.id]);
  res.json(supervisor || null);
}

async function createSupervisor(req, res) {
  const student = await requireStudent(req);
  const existing = await get('SELECT id FROM supervisors WHERE student_id = ?', [student.id]);
  if (existing) {
    throw new ApiError('Supervisor information already exists. Use edit to update it.', 409);
  }

  const supervisor = readSupervisor(req.body);
  await run(
    `INSERT INTO supervisors (student_id, supervisor_name, position, department, company_name,
     contact_number, email) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      student.id,
      supervisor.supervisor_name,
      supervisor.position,
      supervisor.department,
      supervisor.company_name,
      supervisor.contact_number,
      supervisor.email,
    ]
  );

  res.status(201).json(await get('SELECT * FROM supervisors WHERE student_id = ?', [student.id]));
}

async function updateSupervisor(req, res) {
  const student = await requireStudent(req);
  const existing = await get('SELECT id FROM supervisors WHERE student_id = ?', [student.id]);
  if (!existing) {
    throw new ApiError('Supervisor information not found. Add a supervisor first.', 404);
  }

  const supervisor = readSupervisor(req.body);
  await run(
    `UPDATE supervisors SET supervisor_name = ?, position = ?, department = ?, company_name = ?,
     contact_number = ?, email = ?, updated_at = CURRENT_TIMESTAMP WHERE student_id = ?`,
    [
      supervisor.supervisor_name,
      supervisor.position,
      supervisor.department,
      supervisor.company_name,
      supervisor.contact_number,
      supervisor.email,
      student.id,
    ]
  );

  res.json(await get('SELECT * FROM supervisors WHERE student_id = ?', [student.id]));
}

module.exports = { getSupervisor, createSupervisor, updateSupervisor };
