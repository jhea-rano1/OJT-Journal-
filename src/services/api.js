const delay = (ms = 120) => new Promise((resolve) => setTimeout(resolve, ms));

function read(key, fallback) {
  try {
    const value = localStorage.getItem(`ojt-demo-${key}`);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  localStorage.setItem(`ojt-demo-${key}`, JSON.stringify(value));
  return value;
}

function collectionKey(path) {
  return path.replace(/^\//, '').replace(/\?.*$/, '').replaceAll('/', '-');
}

const today = new Date().toISOString().slice(0, 10);

const profile = {
  full_name: 'Juan Dela Cruz', student_id: '2024-00123', email: 'student@ojt.com',
  course: 'BS Information Technology', year_level: '4th Year', phone: '0917 123 4567',
  address: 'Cebu City, Philippines', school_name: 'Example University',
  ojt_start_date: '2026-10-01', ojt_end_date: '2026-12-18', required_hours: 486,
};

const attendance = [
  { id: 1, date: today, time_in: '08:00', time_out: '17:00', total_hours: 8, status: 'approved' },
  { id: 2, date: '2026-11-28', time_in: '08:15', time_out: '17:15', total_hours: 8, status: 'approved' },
];

const journals = [
  { id: 1, entry_date: today, assigned_tasks: 'Prepare system documentation', activities_performed: 'Updated the OJT project interface and tested core workflows.', skills_learned: 'React, UI testing', status: 'approved' },
];

const weeklyReports = [{ id: 1, start_date: '2026-11-30', end_date: today, tasks_completed: 'Completed dashboard updates', skills_acquired: 'Component design', status: 'submitted' }];
const reflections = [{ id: 1, date: today, personal_reflection: 'I improved my understanding of collaborative software development.', learning_points: 'Testing and documentation', status: 'draft' }];
const photos = [{ id: 1, activity_date: today, title: 'Daily work session', description: 'Working on the internship portal.', file_name: 'work-session.jpg', file_size: 420000, status: 'approved', uploaded_at: today }];
const supervisors = [{ id: 1, full_name: 'Maria Santos', position: 'IT Supervisor', email: 'maria@example.com', phone: '0918 555 1234' }];
const evaluations = [{ id: 1, evaluation_date: today, professionalism: 5, technical_skills: 5, communication: 4, teamwork: 5, supervisor_comments: 'Very reliable and proactive during assigned tasks.', status: 'approved' }];
const company = { id: 1, company_name: 'Innovation Solutions Inc.', address: 'Cebu IT Park', industry: 'Information Technology', website: 'https://example.com' };

export const api = {
  async get(path) {
    await delay();
    const currentUser = getCurrentUser();
    const storedProfile = read('profile', profile);
    const activeProfile = {
      ...profile,
      ...storedProfile,
      ...(currentUser ? {
        full_name: currentUser.full_name,
        student_id: currentUser.student_id,
        email: currentUser.email,
      } : {}),
    };
    if (path === '/dashboard') {
      const a = read('attendance', attendance);
      const j = read('journals', journals);
      const r = read('weekly-reports', weeklyReports);
      const totalHours = a.reduce((sum, item) => sum + Number(item.total_hours || 0), 0) + 96;
      const requiredHours = activeProfile.required_hours;
      return { profile: activeProfile, stats: { journalEntries: j.length, weeklyReports: r.length, totalHours, completedHours: totalHours }, progress: { completedHours: totalHours, requiredHours, percent: totalHours / requiredHours * 100, remainingHours: Math.max(requiredHours - totalHours, 0) }, requirements: { profile: true, company: true, supervisor: true, attendance: true }, recentJournals: j, recentAttendance: a, completion: { status: 'in_progress' } };
    }
    if (path === '/profile') return activeProfile;
    if (path === '/company') return read('company', company);
    if (path === '/supervisors') return read('supervisors', supervisors);
    if (path === '/attendance') return read('attendance', attendance);
    if (path === '/journals') return read('journals', journals);
    if (path === '/weekly-reports') return read('weekly-reports', weeklyReports);
    if (path === '/reflections') return read('reflections', reflections);
    if (path === '/photos') return read('photos', photos);
    if (path === '/evaluations') return read('evaluations', evaluations);
    if (path === '/completion') return read('completion', { status: 'in_progress', requiredHours: profile.required_hours, completedHours: 112, completion_date: '' });
    if (path === '/corrections') return read('corrections', []);
    if (path === '/workflow/submitted') return read('workflow-submitted', []);
    if (path === '/reports') {
      const a = read('attendance', attendance);
      const j = read('journals', journals);
      const w = read('weekly-reports', weeklyReports);
      const r = read('reflections', reflections);
      const e = read('evaluations', evaluations);
      const totalHours = a.reduce((sum, item) => sum + Number(item.total_hours || 0), 0) + 96;
      return { profile, range: { from: profile.ojt_start_date, to: today }, totals: { trainingHours: totalHours }, progress: { completedHours: totalHours, requiredHours: profile.required_hours, remainingHours: Math.max(profile.required_hours - totalHours, 0), completionDate: null }, attendance: { totalHours, firstDate: a.at(-1)?.date, lastDate: a[0]?.date }, attendanceRecords: a, journals: j, weeklyReports: w, reflections: r, evaluations: e, attendanceSummary: { totalHours, firstDate: a.at(-1)?.date, lastDate: a[0]?.date } };
    }
    if (path === '/admin') return { totalStudents: 12, activeStudents: 10, completedStudents: 2, totalHours: 1368 };
    if (path === '/admin/students') return read('admin-students', [{ id: 1, full_name: 'Juan Dela Cruz', student_id: '2024-00123', course: 'BS IT', status: 'active', totalHours: 112 }]);
    return {};
  },

  async post(path, payload) { await delay(); return this.save(path, payload); },
  async put(path, payload) { await delay(); return this.save(path, payload); },
  async delete(path) { await delay(); const parts = path.split('/').filter(Boolean); if (parts[0] === 'attendance') this.remove('attendance', Number(parts[1])); else if (parts[0] === 'journals') this.remove('journals', Number(parts[1])); else if (parts[0] === 'weekly-reports') this.remove('weekly-reports', Number(parts[1])); else if (parts[0] === 'reflections') this.remove('reflections', Number(parts[1])); else if (parts[0] === 'photos') this.remove('photos', Number(parts[1])); else if (parts[0] === 'evaluations') this.remove('evaluations', Number(parts[1])); return { success: true }; },

  async save(path, payload) {
    const parts = path.split('/').filter(Boolean);
    const base = parts[0];
    if (base === 'profile') return write('profile', { ...read('profile', profile), ...payload });
    if (base === 'company') return write('company', { ...read('company', company), ...payload });
    if (base === 'supervisors') return write('supervisors', [{ ...(read('supervisors', supervisors)[0] || {}), ...payload }]);
    if (base === 'completion') return write('completion', { ...payload, status: 'completed' });
    const map = { attendance: 'attendance', journals: 'journals', 'weekly-reports': 'weekly-reports', reflections: 'reflections', photos: 'photos', evaluations: 'evaluations', corrections: 'corrections' };
    const key = map[base];
    if (!key) return payload;
    const current = read(key, base === 'attendance' ? attendance : base === 'journals' ? journals : base === 'weekly-reports' ? weeklyReports : base === 'reflections' ? reflections : base === 'photos' ? photos : base === 'evaluations' ? evaluations : []);
    if (parts[1]) {
      const id = Number(parts[1]);
      const next = current.map((item) => item.id === id ? { ...item, ...payload } : item);
      write(key, next);
      return next.find((item) => item.id === id);
    }
    const item = { id: Date.now(), status: 'draft', ...payload };
    write(key, [item, ...current]);
    return item;
  },

  remove(key, id) {
    const fallback = key === 'attendance' ? attendance : key === 'journals' ? journals : key === 'weekly-reports' ? weeklyReports : key === 'reflections' ? reflections : key === 'photos' ? photos : key === 'evaluations' ? evaluations : [];
    write(key, read(key, fallback).filter((item) => item.id !== id));
  },
  async upload(path, data) {
    await delay();
    const payload = Object.fromEntries(data);
    if (path.startsWith('/photos')) {
      const file = data.get('photo');
      payload.file_path = await fileToDataUrl(file);
      payload.original_name = file?.name || 'photo';
      payload.file_size = file?.size || 0;
      payload.uploaded_at = today;
      payload.caption = payload.caption || payload.original_name;
    }
    return this.post(path, payload);
  },
  async putUpload(path, data) {
    await delay();
    const payload = Object.fromEntries(data);
    if (path.startsWith('/photos')) {
      const file = data.get('photo');
      if (file) {
        payload.file_path = await fileToDataUrl(file);
        payload.original_name = file.name;
        payload.file_size = file.size;
      }
    }
    return this.put(path, payload);
  },
};

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem('ojt-demo-user') || 'null');
  } catch {
    return null;
  }
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve('');
    if (typeof file === 'string') return resolve(file);
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read the selected photo.'));
    reader.readAsDataURL(file);
  });
}
