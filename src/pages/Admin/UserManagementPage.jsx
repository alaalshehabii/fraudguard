/**
 * Admin User Management · full CRUD-style UI (frontend only, no persistence).
 */
import { useState } from 'react';
import { Plus, Edit2, Trash2, ToggleLeft, ToggleRight, Search } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card       from '../../components/ui/Card';
import Pagination from '../../components/ui/Pagination';
import { usePaged } from '../../hooks/usePaged';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import styles from './UserManagementPage.module.css';

const ROLE_COLOR = { analyst:'#0f6b63', admin:'#b7791f' };

export default function UserManagementPage() {
  const { users, addUser, updateUser, toggleUserActive, deleteUser } = useData();
  const { currentUser } = useAuth();
  const actor = currentUser?.name || 'Admin';

  const [search, setSearch] = useState('');
  const [modal,  setModal]  = useState(null); // null | 'add' | 'edit'
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name:'', email:'', username:'', role:'analyst', department:'', password:'' });

  const isSelf = (user) => user.id === currentUser?.id || user.username === currentUser?.username;
  const activeAdmins = users.filter(u => u.role === 'admin' && u.active !== false);
  const isLastAdmin = (user) => user.role === 'admin' && user.active !== false && activeAdmins.length <= 1;

  function toggleActive(user) {
    if (isSelf(user)) {
      window.alert('You cannot disable the account you are currently signed in as.');
      return;
    }
    if (user.active !== false && isLastAdmin(user)) {
      window.alert('You cannot disable the last active administrator.');
      return;
    }
    toggleUserActive(user, actor);
  }

  function removeUser(user) {
    if (isSelf(user)) {
      window.alert('You cannot delete the account you are currently signed in as.');
      return;
    }
    if (isLastAdmin(user)) {
      window.alert('You cannot delete the last active administrator.');
      return;
    }
    if (window.confirm(`Delete ${user.name}? This cannot be undone.`)) {
      deleteUser(user, actor);
    }
  }

  function openEdit(user) {
    setEditing(user.id);
    setForm({ name: user.name, email: user.email, username: user.username, role: user.role, department: user.department, password: '' });
    setModal('edit');
  }

  function openAdd() {
    setEditing(null);
    setForm({ name:'', email:'', username:'', role:'analyst', department:'', password:'' });
    setModal('add');
  }

  function saveUser(e) {
    e.preventDefault();
    if (modal === 'add') {
      addUser(form, actor);
    } else {
      updateUser(editing, form, actor);
    }
    setModal(null);
  }

  const filtered = users.filter(u =>
    !search || u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    u.role.toLowerCase().includes(search.toLowerCase())
  );

  const { pageData, paginationProps } = usePaged(filtered, 10);

  return (
    <div className={styles.page}>
      <PageHeader
        title="User Management"
        subtitle="Manage user accounts, roles, and access"
        actions={
          <button className={styles.addBtn} onClick={openAdd}>
            <Plus size={15} /> Add User
          </button>
        }
      />

      <Card>
        <div className={styles.toolbar}>
          <div className={styles.searchBox}>
            <Search size={15} className={styles.searchIcon} />
            <input
              className={styles.searchInput}
              placeholder="Search users…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <span className={styles.count}>{filtered.length} users</span>
        </div>

        <table className={styles.table}>
          <thead>
            <tr>{['User','Role','Department','Email','Status','Actions'].map(h=>(
              <th key={h} className={styles.th}>{h}</th>
            ))}</tr>
          </thead>
          <tbody>
            {pageData.map(u => (
              <tr key={u.id} className={styles.row}>
                <td className={styles.td}>
                  <div className={styles.userCell}>
                    <div className={styles.avatar} style={{ background: ROLE_COLOR[u.role]+'33', color: ROLE_COLOR[u.role] }}>
                      {u.avatar}
                    </div>
                    <div>
                      <p className={styles.userName}>{u.name}</p>
                      <p className={styles.userSub}>@{u.username}</p>
                    </div>
                  </div>
                </td>
                <td className={styles.td}>
                  <span className={styles.roleBadge} style={{ background: ROLE_COLOR[u.role]+'22', color: ROLE_COLOR[u.role] }}>
                    {u.role}
                  </span>
                </td>
                <td className={styles.td}>{u.department}</td>
                <td className={styles.td}>{u.email}</td>
                <td className={styles.td}>
                  <span className={u.active ? styles.activeBadge : styles.inactiveBadge}>
                    {u.active ? 'Active' : 'Disabled'}
                  </span>
                </td>
                <td className={styles.td}>
                  <div className={styles.actionBtns}>
                    <button className={styles.editBtn} onClick={() => openEdit(u)} aria-label="Edit user">
                      <Edit2 size={14} />
                    </button>
                    {u.role === 'analyst' && (
                      <button
                        className={u.active ? styles.disableBtn : styles.enableBtn}
                        onClick={() => toggleActive(u)}
                        title={u.active ? 'Disable user' : 'Enable user'}
                        aria-label={u.active ? 'Disable user' : 'Enable user'}
                      >
                        {u.active ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
                      </button>
                    )}
                    <button
                      className={styles.editBtn}
                      onClick={() => removeUser(u)}
                      disabled={isSelf(u) || isLastAdmin(u)}
                      title={isSelf(u) ? 'You cannot delete your own account' : (isLastAdmin(u) ? 'Cannot delete the last admin' : 'Delete user')}
                      aria-label="Delete user"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination {...paginationProps} />
      </Card>

      {/* Modal */}
      {modal && (
        <div className={styles.modalOverlay} onClick={() => setModal(null)}>
          <div className={styles.modal} onClick={e => e.stopPropagation()}>
            <h3 className={styles.modalTitle}>{modal === 'add' ? 'Add New User' : 'Edit User'}</h3>
            <form onSubmit={saveUser} className={styles.modalForm}>
              {[
                { label:'Full Name',   key:'name',       type:'text'  },
                { label:'Email',       key:'email',      type:'email' },
                { label:'Username',    key:'username',   type:'text'  },
                { label:'Department',  key:'department', type:'text'  },
              ].map(({ label, key, type }) => (
                <div key={key} className={styles.field}>
                  <label className={styles.label}>{label}</label>
                  <input
                    type={type}
                    className={styles.input}
                    value={form[key]}
                    onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                    required
                  />
                </div>
              ))}
              <div className={styles.field}>
                <label className={styles.label}>Role</label>
                <select
                  className={styles.input}
                  value={form.role}
                  onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                >
                  <option value="analyst">Analyst</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className={styles.field}>
                <label className={styles.label}>
                  Password {modal === 'edit' && <span style={{ color: 'var(--text-subtle)', fontWeight: 400 }}>(leave blank to keep current)</span>}
                </label>
                <input
                  type="text"
                  className={styles.input}
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  placeholder={modal === 'add' ? 'Set a login password' : '••••••••'}
                  required={modal === 'add'}
                />
              </div>
              <div className={styles.modalBtns}>
                <button type="button" className={styles.cancelBtn} onClick={() => setModal(null)}>Cancel</button>
                <button type="submit" className={styles.saveBtn}>
                  {modal === 'add' ? 'Create User' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
