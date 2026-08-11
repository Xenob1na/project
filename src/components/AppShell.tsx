import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { CalendarDays, Eye, LockKeyhole, LogOut, Pencil, Upload, UserRound } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useEditMode } from '@/context/EditModeContext';
import { PasswordConfirmModal } from '@/components/PasswordConfirmModal';

export function AppShell() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const { isWorkMode, exitWorkMode } = useEditMode();
  const [passwordOpen, setPasswordOpen] = useState(false);
  const isAdmin = profile?.role === 'admin';

  async function handleSignOut() {
    await signOut();
    navigate('/login');
  }

  if (!isWorkMode) {
    return (
      <>
        <Outlet />
        {isAdmin && (
          <button className="floating-lock" onClick={() => setPasswordOpen(true)} title="Войти в режим работы">
            <LockKeyhole size={20} />
          </button>
        )}
        <PasswordConfirmModal open={passwordOpen} onClose={() => setPasswordOpen(false)} />
      </>
    );
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <NavLink to="/schedule" className="brand">
            <span className="brand-mark"><CalendarDays size={21} strokeWidth={2.4} /></span>
            <span><strong>МБОУ</strong><em> "Средняя школа №10"</em></span>
          </NavLink>
          <nav className="main-nav">
            <NavLink to="/schedule" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}><CalendarDays size={16} /> Расписание</NavLink>
            {isAdmin && <NavLink to="/admin" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}><Upload size={16} /> Импорт</NavLink>}
          </nav>
          {isAdmin && (
            <div className="mode-toggle">
              <button className="mode-pill work" onClick={exitWorkMode}>
                <Pencil size={15} /> Режим работы · выключить
              </button>
            </div>
          )}
          <div className="account-area">
            <div className="account-avatar"><UserRound size={16} /></div>
            <div className="account-copy">
              <strong>{profile?.email?.split('@')[0] ?? 'Пользователь'}</strong>
              <span>{isAdmin ? 'Админ · работа' : 'Ученик / родитель'}</span>
            </div>
            <button className="icon-button" onClick={handleSignOut} title="Выйти"><LogOut size={17} /></button>
          </div>
        </div>
      </header>
      <Outlet />
      <PasswordConfirmModal open={passwordOpen} onClose={() => setPasswordOpen(false)} />
    </>
  );
}
