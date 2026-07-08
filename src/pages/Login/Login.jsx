/**
 * Login page · handles credential entry and role-based redirect.
 * Navigation happens ONLY inside useEffect or event handlers.
 */
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Eye, EyeOff, Lock, User, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import styles from './Login.module.css';

const ROLE_HOME = {
  analyst: '/analyst/dashboard',
  admin:   '/admin',
};

export default function Login() {
  const { login, isAuthenticated, currentUser } = useAuth();
  const navigate  = useNavigate();

  const [form,         setForm]         = useState({ username: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error,        setError]        = useState('');
  const [loading,      setLoading]      = useState(false);
  const [redirecting,  setRedirecting]  = useState(false);

  // Redirect users who are ALREADY authenticated when they land on /login.
  // (Runs once on mount; the fresh-login flow is handled in handleSubmit.)
  useEffect(() => {
    if (isAuthenticated && currentUser) {
      navigate(ROLE_HOME[currentUser.role] || '/analyst/dashboard', { replace: true });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function handleChange(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.username || !form.password) {
      setError('Please enter both username and password.');
      return;
    }

    setLoading(true);
    await new Promise(r => setTimeout(r, 500)); // brief auth delay

    const result = login(form.username, form.password);

    if (!result.success) {
      setLoading(false);
      setError(result.error);
      return;
    }

    // Success · show a transition loader, then route into the console.
    setLoading(false);
    setRedirecting(true);
    const dest = ROLE_HOME[result.user.role] || '/analyst/dashboard';
    setTimeout(() => navigate(dest, { replace: true }), 1000);
  }

  // Full-screen loading transition after sign-in (and for already-authed users)
  if (redirecting || (isAuthenticated && currentUser)) {
    return (
      <div className={styles.redirect}>
        <div className={styles.redirectSpinner} />
        <div className={styles.redirectTrack}><span className={styles.redirectBar} /></div>
        <p className={styles.redirectText}>Preparing your console…</p>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {/* Decorative squiggle across the top */}
      <svg className={styles.squiggle} viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0,50 C180,12 360,80 540,45 C720,10 900,78 1080,44 C1260,12 1380,66 1440,44"
              fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="2" />
      </svg>

      {/* Decorative flowing waves at the bottom */}
      <svg className={styles.waves} viewBox="0 0 1440 220" preserveAspectRatio="none" aria-hidden="true">
        <path className={styles.waveA} d="M0,120 C240,60 480,180 720,120 C960,60 1200,180 1440,120 L1440,220 L0,220 Z" />
        <path className={styles.waveB} d="M0,150 C240,95 480,205 720,150 C960,85 1200,195 1440,150 L1440,220 L0,220 Z" />
      </svg>

      <div className={styles.card}>
        <div className={styles.logo}><ShieldCheck size={34} color="#fff" strokeWidth={2.2} /></div>
        <h1 className={styles.brandTitle}>FraudGuard</h1>
        <p className={styles.brandTitleAr}>درع الحماية المصرفية</p>
        <p className={styles.subtitle}>Sign in to the Bahrain fraud detection console</p>

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          {error && (
            <div className={styles.errorBanner} role="alert">
              <AlertCircle size={16} /><span>{error}</span>
            </div>
          )}

          <div className={styles.field}>
            <label htmlFor="username" className={styles.label}>Username</label>
            <div className={styles.inputWrapper}>
              <User size={16} className={styles.inputIcon} />
              <input
                id="username" name="username" type="text"
                autoComplete="username" autoFocus
                className={styles.input} placeholder="Enter your username"
                value={form.username} onChange={handleChange}
              />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="password" className={styles.label}>Password</label>
            <div className={styles.inputWrapper}>
              <Lock size={16} className={styles.inputIcon} />
              <input
                id="password" name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                className={styles.input} placeholder="Enter your password"
                value={form.password} onChange={handleChange}
              />
              <button
                type="button" className={styles.eyeBtn}
                onClick={() => setShowPassword(v => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button type="submit" className={styles.submitBtn} disabled={loading}>
            {loading && <span className={styles.spinner} aria-hidden="true" />}
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <p className={styles.footer}>Manama, Kingdom of Bahrain</p>
      </div>
    </div>
  );
}
