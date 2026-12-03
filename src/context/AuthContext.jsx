import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const AuthContext = createContext(null);

const defaultUsers = {
  'student@ojt.com': { id: 1, role: 'student', full_name: 'Juan Dela Cruz', email: 'student@ojt.com', student_id: '2024-00123' },
  'admin@ojt.com': { id: 2, role: 'admin', full_name: 'OJT Administrator', email: 'admin@ojt.com', student_id: 'ADMIN-001' },
};

function readRegisteredUsers() {
  try {
    const users = JSON.parse(window.localStorage.getItem('ojt-registered-users') || '[]');
    return Array.isArray(users) ? users : [];
  } catch {
    return [];
  }
}

function publicUser(account) {
  return {
    id: account.id,
    role: account.role,
    full_name: account.full_name,
    email: account.email,
    student_id: account.student_id,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('ojt-demo-user');
      if (saved) setUser(JSON.parse(saved));
    } catch {}
    setLoading(false);
  }, []);

  async function login(identifier, password) {
    await new Promise((resolve) => setTimeout(resolve, 350));
    const key = String(identifier).trim().toLowerCase();
    if (!key) throw new Error('Email address or Student ID is required.');
    if (!password) throw new Error('Password is required.');

    const registered = readRegisteredUsers().find((account) =>
      String(account.email).trim().toLowerCase() === key ||
      String(account.student_id).trim().toLowerCase() === key
    );

    if (registered) {
      if (password !== registered.password) throw new Error('Invalid password.');
      const match = publicUser(registered);
      window.localStorage.setItem('ojt-demo-user', JSON.stringify(match));
      setUser(match);
      return match;
    }

    const match = defaultUsers[key] || (key === '2024-00123' ? defaultUsers['student@ojt.com'] : null);
    if (!match) throw new Error('Account not found. Register first or use the demo account.');
    if (password !== 'password123') throw new Error('Invalid password. Try password123.');

    window.localStorage.setItem('ojt-demo-user', JSON.stringify(match));
    setUser(match);
    return match;
  }

  async function register(payload) {
    await new Promise((resolve) => setTimeout(resolve, 350));
    const email = String(payload.email).trim().toLowerCase();
    const studentId = String(payload.student_id).trim();
    const registeredUsers = readRegisteredUsers();

    const duplicate = registeredUsers.find((account) =>
      String(account.email).trim().toLowerCase() === email ||
      String(account.student_id).trim().toLowerCase() === studentId.toLowerCase()
    );
    if (duplicate) throw new Error('An account with this email or Student ID already exists.');

    const account = {
      id: Date.now(),
      role: 'student',
      full_name: String(payload.full_name).trim(),
      email,
      student_id: studentId,
      password: payload.password,
    };

    window.localStorage.setItem('ojt-registered-users', JSON.stringify([...registeredUsers, account]));
    window.localStorage.removeItem('ojt-demo-user');
    setUser(null);
    return publicUser(account);
  }

  function logout() {
    window.localStorage.removeItem('ojt-demo-user');
    setUser(null);
  }

  async function refreshUser() {
    if (user) setUser({ ...user });
  }

  const value = useMemo(() => ({ user, loading, login, register, logout, refreshUser }), [user, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
