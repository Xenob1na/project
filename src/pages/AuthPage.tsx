import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarDays, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const isSignup = mode === 'signup';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);
    const result = isSignup ? await signUp(email, password) : await signIn(email, password);
    setSubmitting(false);
    if (result.error) {
      setError(result.error.message.includes('Invalid login') ? 'Неверный email или пароль.' : 'Не удалось выполнить действие. Проверьте данные и попробуйте снова.');
      return;
    }
    if (isSignup) {
      setNotice('Аккаунт создан. Теперь можно войти в систему.');
    } else {
      const from = (location.state as { from?: string } | null)?.from ?? '/schedule';
      navigate(from, { replace: true });
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-decoration auth-decoration-one" />
      <div className="auth-decoration auth-decoration-two" />
      <section className="auth-card">
        <div className="auth-brand"><span className="brand-mark large"><CalendarDays size={24} /></span><strong>School<em>board</em></strong></div>
        <div className="auth-heading"><span className="eyebrow">Портал расписания</span><h1>{isSignup ? 'Создайте аккаунт' : 'С возвращением'}</h1><p>{isSignup ? 'Получите доступ к расписанию вашей школы.' : 'Войдите, чтобы открыть актуальное расписание.'}</p></div>
        <form onSubmit={handleSubmit} className="auth-form">
          <label>Email<input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /><Mail size={17} /></label>
          <label>Пароль<div className="password-wrap"><input type={showPassword ? 'text' : 'password'} required minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Минимум 6 символов" /><LockKeyhole size={17} /><button type="button" onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>
          {error && <div className="form-error">{error}</div>}
          {notice && <div className="form-notice">{notice}</div>}
          <button className="primary-button full" disabled={submitting}>{submitting ? 'Загрузка…' : isSignup ? 'Создать аккаунт' : 'Войти'} <ArrowRight size={17} /></button>
        </form>
        <p className="auth-switch">{isSignup ? 'Уже есть аккаунт?' : 'Нет аккаунта?'} <Link to={isSignup ? '/login' : '/signup'}>{isSignup ? 'Войти' : 'Зарегистрироваться'}</Link></p>
      </section>
      <div className="auth-note"><ShieldIcon /> Данные расписания защищены и доступны только вашей школе</div>
    </main>
  );
}

function ShieldIcon() { return <span className="tiny-shield"><LockKeyhole size={12} /></span>; }
