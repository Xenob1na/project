import { createContext, useContext, useState, type ReactNode } from 'react';
import { useAuth } from '@/context/AuthContext';
import { verifyPassword } from '@/services/scheduleService';

type EditMode = 'view' | 'work';

interface EditModeContextValue {
  mode: EditMode;
  activating: boolean;
  isWorkMode: boolean;
  requestWorkMode: (password: string) => Promise<{ ok: boolean; error?: string }>;
  exitWorkMode: () => void;
}

const EditModeContext = createContext<EditModeContextValue | undefined>(undefined);

export function EditModeProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth();
  const [mode, setMode] = useState<EditMode>('view');
  const [activating, setActivating] = useState(false);

  async function requestWorkMode(password: string) {
    if (!profile?.email) return { ok: false, error: 'Не удалось определить аккаунт администратора.' };
    setActivating(true);
    const ok = await verifyPassword(profile.email, password);
    setActivating(false);
    if (ok) {
      setMode('work');
      return { ok: true };
    }
    return { ok: false, error: 'Неверный пароль. Режим не изменён.' };
  }

  function exitWorkMode() {
    setMode('view');
  }

  return (
    <EditModeContext.Provider
      value={{ mode, activating, isWorkMode: mode === 'work', requestWorkMode, exitWorkMode }}
    >
      {children}
    </EditModeContext.Provider>
  );
}

export function useEditMode() {
  const value = useContext(EditModeContext);
  if (!value) throw new Error('useEditMode must be used inside EditModeProvider');
  return value;
}
