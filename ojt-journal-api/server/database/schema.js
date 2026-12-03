const createTables = `
CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  student_id TEXT NOT NULL UNIQUE,
  course TEXT,
  year_level TEXT,
  school_name TEXT,
  contact_number TEXT,
  email TEXT UNIQUE,
  password_hash TEXT,
  role TEXT NOT NULL DEFAULT 'student',
  school_logo TEXT,
  required_hours REAL NOT NULL DEFAULT 500,
  required_journal_entries INTEGER NOT NULL DEFAULT 20,
  required_weekly_reports INTEGER NOT NULL DEFAULT 4,
  ojt_start_date TEXT,
  ojt_end_date TEXT,
  completion_status TEXT NOT NULL DEFAULT 'in_progress',
  completion_date TEXT,
  authorized_by TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS admins (
  student_id INTEGER PRIMARY KEY,
  permissions TEXT DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS companies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL UNIQUE,
  company_name TEXT NOT NULL,
  company_address TEXT,
  company_background TEXT,
  department TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS supervisors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL UNIQUE,
  supervisor_name TEXT NOT NULL,
  position TEXT,
  department TEXT,
  company_name TEXT,
  contact_number TEXT,
  email TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS journals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL,
  entry_date TEXT NOT NULL,
  assigned_tasks TEXT,
  activities_performed TEXT,
  skills_learned TEXT,
  challenges TEXT,
  solutions TEXT,
  reflection TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  submitted_at TEXT,
  approved_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS attendance (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL,
  date TEXT NOT NULL,
  time_in TEXT NOT NULL,
  time_out TEXT NOT NULL,
  total_hours REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  submitted_at TEXT,
  approved_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  UNIQUE (student_id, date)
);

CREATE TABLE IF NOT EXISTS weekly_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL,
  week_number INTEGER NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  tasks_completed TEXT,
  skills_acquired TEXT,
  challenges TEXT,
  reflection TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  submitted_at TEXT,
  approved_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  UNIQUE (student_id, week_number)
);

CREATE TABLE IF NOT EXISTS reflections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL,
  date TEXT NOT NULL,
  new_skills TEXT,
  knowledge_gained TEXT,
  challenges TEXT,
  areas_for_improvement TEXT,
  personal_reflection TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  submitted_at TEXT,
  approved_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL,
  caption TEXT NOT NULL,
  description TEXT,
  activity_date TEXT NOT NULL,
  file_path TEXT NOT NULL,
  original_name TEXT,
  mime_type TEXT,
  file_size INTEGER,
  status TEXT NOT NULL DEFAULT 'draft',
  submitted_at TEXT,
  approved_at TEXT,
  uploaded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS evaluations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL,
  evaluation_date TEXT NOT NULL,
  work_performance INTEGER NOT NULL,
  attendance_punctuality INTEGER NOT NULL,
  communication_skills INTEGER NOT NULL,
  teamwork_cooperation INTEGER NOT NULL,
  technical_skills INTEGER NOT NULL,
  work_attitude INTEGER NOT NULL,
  overall_rating REAL NOT NULL,
  supervisor_comments TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS correction_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL,
  record_type TEXT NOT NULL,
  record_id INTEGER NOT NULL,
  reason TEXT NOT NULL,
  requested_changes TEXT NOT NULL,
  request_status TEXT NOT NULL DEFAULT 'pending',
  reviewed_by INTEGER,
  reviewer_name TEXT,
  review_comment TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at TEXT,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewed_by) REFERENCES students(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL,
  record_type TEXT NOT NULL,
  record_id INTEGER NOT NULL,
  action TEXT NOT NULL,
  previous_values TEXT,
  updated_values TEXT,
  performed_by INTEGER,
  performed_by_name TEXT,
  reason TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_journals_student_date ON journals(student_id, entry_date);
CREATE INDEX IF NOT EXISTS idx_attendance_student_date ON attendance(student_id, date);
CREATE INDEX IF NOT EXISTS idx_weekly_student_week ON weekly_reports(student_id, week_number);
CREATE INDEX IF NOT EXISTS idx_reflections_student_date ON reflections(student_id, date);
CREATE INDEX IF NOT EXISTS idx_photos_student_date ON photos(student_id, activity_date);
CREATE INDEX IF NOT EXISTS idx_evaluations_student_date ON evaluations(student_id, evaluation_date);
CREATE INDEX IF NOT EXISTS idx_corrections_student ON correction_requests(student_id, created_at);
CREATE INDEX IF NOT EXISTS idx_corrections_status ON correction_requests(request_status, created_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_corrections_pending_record
  ON correction_requests(student_id, record_type, record_id)
  WHERE request_status = 'pending';
CREATE INDEX IF NOT EXISTS idx_audit_student ON audit_logs(student_id, created_at);
CREATE INDEX IF NOT EXISTS idx_audit_record ON audit_logs(record_type, record_id);
`;

module.exports = { createTables };
