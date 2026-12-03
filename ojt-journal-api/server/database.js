const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const { createTables } = require('./database/schema');

const databaseFolder = path.join(__dirname, 'database');
const databaseFile = path.join(databaseFolder, 'ojt.db');

fs.mkdirSync(databaseFolder, { recursive: true });
fs.mkdirSync(path.join(__dirname, 'uploads'), { recursive: true });

const db = new sqlite3.Database(databaseFile);

db.configure('busyTimeout', 5000);

function exec(sql) {
  return new Promise((resolve, reject) => {
    db.exec(sql, (error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function onRun(error) {
      if (error) reject(error);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (error, row) => {
      if (error) reject(error);
      else resolve(row);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (error, rows) => {
      if (error) reject(error);
      else resolve(rows);
    });
  });
}

async function initializeDatabase() {
  await exec('PRAGMA foreign_keys = ON;');
  await exec(createTables);

  const columns = await all('PRAGMA table_info(students)');
  const columnNames = columns.map((column) => column.name);

  if (!columnNames.includes('password_hash')) {
    await run('ALTER TABLE students ADD COLUMN password_hash TEXT');
  }
  if (!columnNames.includes('role')) {
    await run("ALTER TABLE students ADD COLUMN role TEXT NOT NULL DEFAULT 'student'");
  }

  // Ensure admins table exists (1:1 link to students for admin users)
  await run(`
    CREATE TABLE IF NOT EXISTS admins (
      student_id INTEGER PRIMARY KEY,
      permissions TEXT DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    )
  `);

  // Link the default admin account (ADMIN001) to the admins table
  const adminStudent = await get(
    "SELECT id FROM students WHERE student_id = 'ADMIN001' AND role = 'admin' LIMIT 1"
  );
  if (adminStudent) {
    await run(
      "INSERT OR IGNORE INTO admins (student_id, permissions) VALUES (?, '{}')",
      [adminStudent.id]
    );
  }

  const recordTables = [
    { name: 'journals', timestamp: 'updated_at' },
    { name: 'attendance', timestamp: 'updated_at' },
    { name: 'weekly_reports', timestamp: 'updated_at' },
    { name: 'reflections', timestamp: 'updated_at' },
    { name: 'photos', timestamp: 'uploaded_at' },
  ];

  for (const table of recordTables) {
    const recordColumns = await all(`PRAGMA table_info(${table.name})`);
    const names = recordColumns.map((column) => column.name);
    const statusIsNew = !names.includes('status');

    if (statusIsNew) {
      await run(`ALTER TABLE ${table.name} ADD COLUMN status TEXT NOT NULL DEFAULT 'draft'`);
    }
    if (!names.includes('submitted_at')) {
      await run(`ALTER TABLE ${table.name} ADD COLUMN submitted_at TEXT`);
    }
    if (!names.includes('approved_at')) {
      await run(`ALTER TABLE ${table.name} ADD COLUMN approved_at TEXT`);
    }

    if (statusIsNew) {
      await run(
        `UPDATE ${table.name}
         SET status = 'approved',
             submitted_at = COALESCE(submitted_at, ${table.timestamp}),
             approved_at = COALESCE(approved_at, ${table.timestamp})
         WHERE student_id IN (
           SELECT id FROM students WHERE completion_status = 'completed'
         )`
      );
      await run(
        `UPDATE ${table.name}
         SET status = 'submitted',
             submitted_at = COALESCE(submitted_at, ${table.timestamp})
         WHERE status = 'draft'`
      );
    }
  }

  try {
    await exec(
      'CREATE UNIQUE INDEX IF NOT EXISTS idx_students_email_unique ON students(email)'
    );
  } catch (error) {
    console.warn(
      'Could not create the unique email index. Resolve duplicate student emails before enabling it.',
      error.message
    );
  }
}

module.exports = {
  db,
  databaseFile,
  initializeDatabase,
  exec,
  run,
  get,
  all,
};
