import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { CheckCircle2, FileSpreadsheet, Info, UploadCloud, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useEditMode } from '@/context/EditModeContext';

export function AdminPage() {
  const { isWorkMode } = useEditMode();
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function chooseFile(nextFile: File | undefined) {
    toast.dismiss();
    if (!nextFile) return;
    if (!/\.(xlsx|xls)$/i.test(nextFile.name)) {
      toast.error('Выберите файл в формате .xlsx или .xls.');
      return;
    }
    setFile(nextFile);
  }

  async function handleUpload() {
    if (!file) return;
    setUploading(true);
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) {
      toast.error('Сессия закончилась. Войдите снова.');
      setUploading(false);
      return;
    }
    const formData = new FormData();
    formData.append('file', file);
    try {
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/upload-schedule`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${sessionData.session.access_token}`,
          apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
        },
        body: formData,
      });
      const result = await response.json() as { message?: string; error?: string };
      if (!response.ok) {
        toast.error(result.error ?? 'Не удалось загрузить расписание.');
        setUploading(false);
        return;
      }
      toast.success(result.message ?? 'Расписание успешно обновлено.');
      setFile(null);
      if (inputRef.current) inputRef.current.value = '';
    } catch {
      toast.error('Не удалось загрузить расписание.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <main className="app-main admin-main">
      <section className="page-intro">
        <div>
          <span className="eyebrow">Центр управления</span>
          <h1>Импорт расписания</h1>
          <p>Загрузите актуальный файл, и расписание обновится автоматически.</p>
        </div>
      </section>

      {!isWorkMode && (
        <div className="admin-mode-hint">
          <Info size={17} />
          <span>Включите «Режим работы» в шапке, чтобы редактировать расписание вручную на странице расписания. Импорт Excel доступен и в режиме просмотра.</span>
        </div>
      )}

      <div className="admin-layout">
        <section className="upload-card">
          <div
            className={dragging ? 'dropzone dragging' : 'dropzone'}
            onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => { event.preventDefault(); setDragging(false); chooseFile(event.dataTransfer.files[0]); }}
            onClick={() => inputRef.current?.click()}
          >
            <input ref={inputRef} type="file" accept=".xlsx,.xls" hidden onChange={(event) => chooseFile(event.target.files?.[0])} />
            {file ? (
              <>
                <div className="file-icon"><FileSpreadsheet size={28} /></div>
                <strong>{file.name}</strong>
                <span>{(file.size / 1024).toFixed(1)} КБ · готов к загрузке</span>
                <button className="remove-file" onClick={(event) => { event.stopPropagation(); setFile(null); }}>
                  <X size={15} /> Удалить
                </button>
              </>
            ) : (
              <>
                <div className="upload-icon"><UploadCloud size={28} /></div>
                <strong>Перетащите Excel-файл сюда</strong>
                <span>или нажмите, чтобы выбрать файл</span>
                <small>Поддерживаются .xlsx и .xls</small>
              </>
            )}
          </div>
          <button className="primary-button full" disabled={!file || uploading} onClick={() => void handleUpload()}>
            {uploading ? 'Обрабатываем файл…' : 'Загрузить расписание'} <UploadCloud size={17} />
          </button>
        </section>

        <aside className="format-card">
          <div className="format-icon"><Info size={19} /></div>
          <h3>Формат файла</h3>
          <p>Подготовьте отдельный лист Excel для каждого дня недели.</p>
          <div className="format-table">
            <div><b>Класс</b><b>1 урок</b><b>2 урок</b></div>
            <div>
              <span>5А</span>
              <span>Математика<br /><small>каб. 201</small></span>
              <span>Русский язык<br /><small>каб. 105</small></span>
            </div>
            <div>
              <span>5Б</span>
              <span>Физика<br /><small>каб. 104</small></span>
              <span>История<br /><small>каб. 203</small></span>
            </div>
          </div>
          <ul>
            <li>Название листа: Пн, Вт, Ср и т.д.</li>
            <li>Первый столбец — класс.</li>
            <li>В ячейке можно указать кабинет в скобках.</li>
            <li>Загрузка заменяет уроки указанных классов.</li>
          </ul>
        </aside>
      </div>
    </main>
  );
}
