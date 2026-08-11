import { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import type { Lesson, LessonFormData, SchoolClass, Subject, Teacher } from '@/types';
import { DAYS_FULL, MAX_LESSONS_PER_DAY } from '@/types';

interface Props {
  open: boolean;
  onClose: () => void;
  onSave: (form: LessonFormData) => Promise<void>;
  onDelete?: () => Promise<void>;
  lesson: Lesson | null;
  classes: SchoolClass[];
  subjects: Subject[];
  teachers: Teacher[];
  defaultClassId: string;
  defaultDay: number;
}

const emptyForm: LessonFormData = {
  class_id: '',
  day_of_week: 0,
  lesson_number: 1,
  start_time: '08:30',
  end_time: '09:15',
  subject_id: '',
  room: '',
  teacher_id: '',
};

export function LessonModal({ open, onClose, onSave, onDelete, lesson, classes, subjects, teachers, defaultClassId, defaultDay }: Props) {
  const [form, setForm] = useState<LessonFormData>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (lesson) {
      setForm({
        class_id: lesson.class_id,
        day_of_week: lesson.day_of_week,
        lesson_number: lesson.lesson_number,
        start_time: lesson.start_time?.slice(0, 5) ?? '',
        end_time: lesson.end_time?.slice(0, 5) ?? '',
        subject_id: lesson.subject_id ?? '',
        room: lesson.room ?? '',
        teacher_id: lesson.teacher_id ?? '',
      });
    } else {
      setForm({ ...emptyForm, class_id: defaultClassId, day_of_week: defaultDay });
    }
  }, [open, lesson, defaultClassId, defaultDay]);

  if (!open) return null;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    if (!form.class_id) { setError('Выберите класс.'); return; }
    if (!form.subject_id) { setError('Выберите предмет.'); return; }
    setSaving(true);
    try {
      await onSave(form);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сохранить урок.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!onDelete) return;
    setDeleting(true);
    try {
      await onDelete();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось удалить урок.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(event) => event.stopPropagation()}>
        <button className="modal-close" onClick={onClose}><X size={18} /></button>
        <h2>{lesson ? 'Редактировать урок' : 'Добавить урок'}</h2>
        <form onSubmit={handleSubmit} className="modal-form lesson-form">
          <div className="form-row">
            <label>
              Класс
              <select value={form.class_id} onChange={(event) => setForm({ ...form, class_id: event.target.value })} required>
                <option value="">Выберите класс</option>
                {classes.map((schoolClass) => <option key={schoolClass.id} value={schoolClass.id}>{schoolClass.name}</option>)}
              </select>
            </label>
            <label>
              День недели
              <select value={form.day_of_week} onChange={(event) => setForm({ ...form, day_of_week: Number(event.target.value) })} required>
                {DAYS_FULL.map((day, index) => <option key={index} value={index}>{day}</option>)}
              </select>
            </label>
          </div>
          <div className="form-row">
            <label>
              Номер урока
              <input type="number" min={1} max={MAX_LESSONS_PER_DAY} value={form.lesson_number} onChange={(event) => setForm({ ...form, lesson_number: Number(event.target.value) })} required />
            </label>
            <label>
              Кабинет
              <input type="text" value={form.room} onChange={(event) => setForm({ ...form, room: event.target.value })} placeholder="Напр. 201" />
            </label>
          </div>
          <div className="form-row">
            <label>
              Начало
              <input type="time" value={form.start_time} onChange={(event) => setForm({ ...form, start_time: event.target.value })} />
            </label>
            <label>
              Конец
              <input type="time" value={form.end_time} onChange={(event) => setForm({ ...form, end_time: event.target.value })} />
            </label>
          </div>
          <label>
            Предмет
            <select value={form.subject_id} onChange={(event) => setForm({ ...form, subject_id: event.target.value })} required>
              <option value="">Выберите предмет</option>
              {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
            </select>
          </label>
          <label>
            Учитель
            <select value={form.teacher_id} onChange={(event) => setForm({ ...form, teacher_id: event.target.value })}>
              <option value="">Не указан</option>
              {teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}
            </select>
          </label>
          {error && <div className="form-error">{error}</div>}
          <div className="modal-actions">
            {lesson && onDelete && (
              <button type="button" className="danger-button" onClick={() => void handleDelete()} disabled={deleting}>
                {deleting ? 'Удаление…' : <><Trash2 size={16} /> Удалить</>}
              </button>
            )}
            <div className="modal-actions-right">
              <button type="button" className="secondary-button" onClick={onClose}>Отменить</button>
              <button type="submit" className="primary-button" disabled={saving}>{saving ? 'Сохранение…' : 'Сохранить'}</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
