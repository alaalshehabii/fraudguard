/**
 * AuthContext · provides authentication state and helpers
 * to the entire application tree.
 */
import { createContext, useContext, useState, useCallback } from 'react';
import { useData } from './DataContext';
import { USERS } from '../data/users';

const AuthContext = createContext(null);

// ── helpers ──────────────────────────────────────────────────────
const STORAGE_KEY = 'fraudguard_user';

const VALID_ROLES = ['analyst', 'admin'];

function loadStoredUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const u = raw ? JSON.parse(raw) : null;
    // Ignore stale sessions whose role no longer exists (e.g. old "manager").
    return u && VALID_ROLES.includes(u.role) ? u : null;
  } catch {
    return null;
  }
}

function persistUser(user) {
  if (user) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(STORAGE_KEY);
  }
}

// ── provider ─────────────────────────────────────────────────────
export function AuthProvider({ children }) {
  const { users } = useData(); // live account list (seed users + any added in User Management)
  const [currentUser, setCurrentUser] = useState(loadStoredUser);

  /**
   * Attempt login against the current user list (so accounts created in
   * User Management can sign in with their own username + password).
   * Returns { success: true, user } or { success: false, error: string }
   */
  const login = useCallback((username, password) => {
    const uname = username.trim().toLowerCase();

    // The live account list (from User Management) reflects edits and the
    // enabled/disabled state; the seed list guarantees the built-in accounts
    // always have a password to match. The live account takes priority so a
    // disabled account can never sign in via the seed copy.
    const liveUser = users.find((u) => u.username?.toLowerCase() === uname);
    const seedUser = USERS.find((u) => u.username?.toLowerCase() === uname);
    const account = liveUser || seedUser;
    const passwordOk =
      (liveUser && liveUser.password === password) ||
      (seedUser && seedUser.password === password);

    if (!account || !passwordOk) {
      return { success: false, error: 'Invalid username or password.' };
    }
    if (account.active === false) {
      return { success: false, error: 'This account has been disabled. Contact your administrator.' };
    }

    // Strip the password before storing in state / localStorage
    const safeUser = { ...account, password: undefined };
    setCurrentUser(safeUser);
    persistUser(safeUser);
    return { success: true, user: safeUser };
  }, [users]);

  const logout = useCallback(() => {
    setCurrentUser(null);
    persistUser(null);
  }, []);

  // Demo convenience: jump to another role's view without logging out.
  const switchRole = useCallback((role) => {
    const acct = USERS.find(u => u.role === role);
    if (!acct) return null;
    const safeUser = { ...acct, password: undefined };
    setCurrentUser(safeUser);
    persistUser(safeUser);
    return safeUser;
  }, []);

  const value = { currentUser, login, logout, switchRole, isAuthenticated: !!currentUser };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ── hook ─────────────────────────────────────────────────────────
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
