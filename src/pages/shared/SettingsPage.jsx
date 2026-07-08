/**
 * Settings page · Profile, Password, and Appearance.
 * Shared across all roles; receives the role prefix via props or URL.
 */
import { useState } from 'react';
import { User, Lock, Palette, Save, Check, Sun, Moon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import PageHeader from '../../components/ui/PageHeader';
import Card       from '../../components/ui/Card';
import styles     from './SettingsPage.module.css';

const TABS = [
  { id: 'profile',  label: 'Profile',    icon: User    },
  { id: 'password', label: 'Password',   icon: Lock    },
  { id: 'theme',    label: 'Appearance', icon: Palette },
];

export default function SettingsPage() {
  const { currentUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const [tab,     setTab]     = useState('profile');
  const [saved,   setSaved]   = useState(false);
  const [profile, setProfile] = useState({
    name:       currentUser?.name       || '',
    email:      currentUser?.email      || '',
    phone:      currentUser?.phone      || '',
    department: currentUser?.department || '',
  });

  function handleSave(e) {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <div className={styles.page}>
      <PageHeader title="Settings" subtitle="Manage your account and preferences" />

      <div className={styles.layout}>
        {/* Sidebar tabs */}
        <nav className={styles.tabs}>
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`${styles.tab} ${tab === id ? styles.tabActive : ''}`}
              onClick={() => setTab(id)}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </nav>

        {/* Content */}
        <div className={styles.content}>
          {tab === 'profile' && (
            <Card title="Profile Information" subtitle="Update your personal details">
              <form onSubmit={handleSave} className={styles.form}>
                <div className={styles.avatarSection}>
                  <div className={styles.bigAvatar}>{currentUser?.avatar}</div>
                  <div>
                    <p className={styles.avatarName}>{currentUser?.name}</p>
                    <p className={styles.avatarRole}>{currentUser?.role} · {currentUser?.department}</p>
                  </div>
                </div>
                <div className={styles.fieldGrid}>
                  <FieldGroup label="Full Name" value={profile.name} onChange={v => setProfile(p => ({ ...p, name: v }))} />
                  <FieldGroup label="Email" type="email" value={profile.email} onChange={v => setProfile(p => ({ ...p, email: v }))} />
                  <FieldGroup label="Phone" value={profile.phone} onChange={v => setProfile(p => ({ ...p, phone: v }))} />
                  <FieldGroup label="Department" value={profile.department} onChange={v => setProfile(p => ({ ...p, department: v }))} />
                </div>
                <SaveBtn saved={saved} />
              </form>
            </Card>
          )}

          {tab === 'password' && (
            <Card title="Change Password" subtitle="Keep your account secure">
              <form onSubmit={handleSave} className={styles.form}>
                <div className={styles.fieldGrid}>
                  <FieldGroup label="Current Password" type="password" value="" onChange={() => {}} />
                  <FieldGroup label="New Password"     type="password" value="" onChange={() => {}} />
                  <FieldGroup label="Confirm Password" type="password" value="" onChange={() => {}} />
                </div>
                <p className={styles.hint}>Password must be at least 8 characters and include letters, numbers, and special characters.</p>
                <SaveBtn saved={saved} label="Update Password" />
              </form>
            </Card>
          )}

          {tab === 'theme' && (
            <Card title="Appearance" subtitle="Choose your interface theme">
              <div className={styles.themeOptions}>
                {[
                  { key: 'light', label: 'Light', icon: Sun },
                  { key: 'dark',  label: 'Dark',  icon: Moon },
                ].map(({ key, label, icon: Icon }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTheme(key)}
                    className={`${styles.themeCard} ${theme === key ? styles.themeCardActive : ''}`}
                  >
                    <div className={`${styles.themePreview} ${styles[`preview${label}`]}`} />
                    <span><Icon size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} />{label}</span>
                  </button>
                ))}
              </div>
              <p className={styles.hint}>Your theme choice is saved and applies across the whole console.</p>
            </Card>
          )}

        </div>
      </div>
    </div>
  );
}

function FieldGroup({ label, type = 'text', value, onChange }) {
  return (
    <div className={styles.field}>
      <label className={styles.label}>{label}</label>
      <input
        type={type}
        className={styles.input}
        value={value}
        onChange={e => onChange(e.target.value)}
      />
    </div>
  );
}

function SaveBtn({ saved, label = 'Save Changes' }) {
  return (
    <button type="submit" className={`${styles.saveBtn} ${saved ? styles.saveBtnSaved : ''}`}>
      {saved ? <><Check size={15} /> Saved!</> : <><Save size={15} /> {label}</>}
    </button>
  );
}
