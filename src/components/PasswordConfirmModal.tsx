import { useState } from 'react';
import { LockKeyhole, ShieldCheck, X } from 'lucide-react';
import { useEditMode } from '@/context/EditModeContext';

interface Props {
  open: boolean;
  onClose: () => void;
}

export function PasswordConfirmModal({ open, onClose }: Props) {
  const { requestWorkMode, activating } = useEditMode();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    const result = await requestWorkMode(password);
    if (result.ok) {
      setPassword('');
      onClose();
    } else {
      setError(result.error ?? 'Ошибка подтверждения.');
    }
  }

  function handleClose() {
    setPassword('');
    setError('');
    onClose();
  }

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal-card" onClick={(event) => event.stopPropagation()}>
        <button className="modal-close" onClick={handleClose}><X size={18} /></button>
        <div className="modal-icon shield"><ShieldCheck size={26} /></div>
        <h2>Подтверждение режима работы</h2>
        <p>Введите пароль администратора, чтобы включить режим редактирования расписания.</p>
        <form onSubmit={handleSubmit} className="modal-form">
          <label>
            Пароль администратора
            <div className="password-input-wrap">
              <LockKeyhole size={17} />
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Ваш пароль"
                autoFocus
              />
            </div>
          </label>
          {error && <div className="form-error">{error}</div>}
          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={handleClose}>Отмена</button>
            <button type="submit" className="primary-button" disabled={activating || !password}>
              {activating ? 'Проверка…' : 'Подтвердить'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
