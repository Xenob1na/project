import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { CalendarDays, MapPin, Pencil, Plus, RefreshCw, UserRound } from 'lucide-react';
import { useEditMode } from '@/context/EditModeContext';
import {
  createLesson,
  deleteLesson,
  fetchClasses,
  fetchLessons,
  fetchSubjects,
  fetchTeachers,
  updateLesson,
} from '@/services/scheduleService';
import type { Lesson, LessonFormData, SchoolClass, Subject, Teacher } from '@/types';
import { DAYS_FULL, DAYS_SHORT, MAX_LESSONS_PER_DAY } from '@/types';
import { LessonModal } from '@/components/LessonModal';

export function SchedulePage() {
  const { isWorkMode } = useEditMode();
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [selectedDay, setSelectedDay] = useState(() => {
    const today = new Date().getDay();
    return today === 0 || today === 6 ? 0 : Math.min(today - 1, 4);
  });
  const [selectedClassId, setSelectedClassId] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);

  const loadSchedule = useCallback(async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true); else setLoading(true);
    setError('');
    try {
      const [classData, lessonData, subjectData, teacherData] = await Promise.all([
        fetchClasses(),
        fetchLessons(),
        fetchSubjects(),
        fetchTeachers(),
      ]);
      setClasses(classData);
      setLessons(lessonData);
      setSubjects(subjectData);
      setTeachers(teacherData);
    } catch {
      setError('Не удалось загрузить расписание. Попробуйте обновить страницу.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { void loadSchedule(); }, [loadSchedule]);

  const dayLessons = useMemo(
    () => lessons.filter((lesson) => lesson.day_of_week === selectedDay),
    [lessons, selectedDay],
  );

  const visibleClasses = useMemo(
    () => selectedClassId === 'all' ? classes : classes.filter((c) => c.id === selectedClassId),
    [classes, selectedClassId],
  );

  const lessonsByClass = useMemo(() => {
    const map = new Map<string, Lesson[]>();
    for (const schoolClass of visibleClasses) {
      map.set(schoolClass.id, []);
    }
    for (const lesson of dayLessons) {
      const arr = map.get(lesson.class_id);
      if (arr) arr.push(lesson);
    }
    for (const arr of map.values()) {
      arr.sort((a, b) => a.lesson_number - b.lesson_number);
    }
    return map;
  }, [dayLessons, visibleClasses]);

  function buildSlots(classLessons: Lesson[]) {
    const byNum = new Map<number, Lesson>();
    for (const lesson of classLessons) byNum.set(lesson.lesson_number, lesson);
    return Array.from({ length: MAX_LESSONS_PER_DAY }, (_, i) => byNum.get(i + 1) ?? null);
  }

  function openAdd(classId?: string) {
    setEditingLesson({ id: '', class_id: classId ?? '', class_name: '', day_of_week: selectedDay, lesson_number: 1, start_time: null, end_time: null, room: null, subject_id: null, subject_name: null, teacher_id: null, teacher_name: null } as Lesson);
    setModalOpen(true);
  }

  function openEdit(lesson: Lesson) {
    setEditingLesson(lesson);
    setModalOpen(true);
  }

  async function handleSave(form: LessonFormData) {
    try {
      if (editingLesson?.id) {
        await updateLesson(editingLesson.id, form);
        toast.success('Урок обновлён');
      } else {
        await createLesson(form);
        toast.success('Урок добавлен');
      }
      await loadSchedule(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Не удалось сохранить урок.';
      toast.error(message);
      throw err;
    }
  }

  async function handleDelete() {
    if (!editingLesson?.id) return;
    try {
      await deleteLesson(editingLesson.id);
      toast.success('Урок удалён');
      await loadSchedule(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Не удалось удалить урок.');
      throw err;
    }
  }
  console.log(fetchLessons())

  return (
    <main className={isWorkMode ? 'app-main' : 'app-main view-mode'}>
      {isWorkMode && (
        <section className="page-intro">
          <div>
            <span className="eyebrow">Учебная неделя · 2026/27</span>
            <h1>Расписание</h1>
            <p>Режим работы — редактирование расписания.</p>
          </div>
          <div className="page-intro-actions">
            <button className="primary-button" onClick={() => openAdd()}><Plus size={17} /> Добавить урок</button>
            <button className="secondary-button" onClick={() => void loadSchedule(true)} disabled={refreshing}>
              <RefreshCw size={16} className={refreshing ? 'spin' : ''} /> {refreshing ? 'Обновление…' : 'Обновить'}
            </button>
          </div>
        </section>
      )}

      <div className="schedule-controls">
        <div className="day-tabs">
          {DAYS_SHORT.map((day, index) => (
            <button key={day} className={selectedDay === index ? 'day-tab active' : 'day-tab'} onClick={() => setSelectedDay(index)}>
              <span>{day}</span>
              <small>{dayLessons.filter((lesson) => lesson.day_of_week === index).length}</small>
            </button>
          ))}
        </div>
        <div className="class-filter">
          <select value={selectedClassId} onChange={(e) => setSelectedClassId(e.target.value)}>
            <option value="all">Все классы</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>

      {isWorkMode && (
        <div className="day-label">{DAYS_FULL[selectedDay]} · всего уроков: {dayLessons.length}</div>
      )}

      {error && <div className="form-error page-message">{error}</div>}

      {loading ? (
        <div className="loading-card"><div className="spinner" /><span>Загружаем расписание…</span></div>
      ) : classes.length === 0 ? (
        <div className="loading-card empty-state"><CalendarDays size={32} /><span>Нет расписания</span></div>
      ) : (
        <section className={selectedClassId === 'all' ? 'class-grid' : 'class-grid single'}>
          {visibleClasses.map((schoolClass) => {
            const classLessons = lessonsByClass.get(schoolClass.id) ?? [];
            const slots = buildSlots(classLessons);
            return (
              <div className="class-card" key={schoolClass.id}>
                <div className="class-card-header">
                  <h3>{schoolClass.name}</h3>
                  {isWorkMode && (
                    <button className="card-add-btn" onClick={() => openAdd(schoolClass.id)} title="Добавить урок">
                      <Plus size={15} />
                    </button>
                  )}
                </div>
                <ul className="lesson-list">
                  {slots.map((lesson, i) => (
                    <li className={lesson ? 'lesson-item' : 'lesson-item empty'} key={i}>
                      <div className="lesson-item-num">{i + 1}</div>
                      <div className="lesson-item-body">
                        {lesson ? (
                          <>
                            <strong>{lesson.subjects.name ?? 'Предметы'}</strong>
                            <div className="lesson-item-meta">
                              {lesson.start_time && <span>{lesson.start_time.slice(0, 5)}{lesson.end_time ? `–${lesson.end_time.slice(0, 5)}` : ''}</span>}
                              {lesson.room && <span><MapPin size={12} /> {lesson.room}</span>}
                              {lesson.teachers.name && <span><UserRound size={12} /> {lesson.teachers.name}</span>}
                            </div>
                          </>
                        ) : (
                          <span className="lesson-empty-label">Свободно</span>
                        )}
                      </div>
                      {isWorkMode && lesson && (
                        <button className="lesson-item-edit" onClick={() => openEdit(lesson)} title="Редактировать">
                          <Pencil size={13} />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </section>
      )}

      <LessonModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        onDelete={editingLesson?.id ? handleDelete : undefined}
        lesson={editingLesson?.id ? editingLesson : null}
        classes={classes}
        subjects={subjects}
        teachers={teachers}
        defaultClassId={editingLesson?.class_id || (selectedClassId !== 'all' ? selectedClassId : classes[0]?.id ?? '')}
        defaultDay={selectedDay}
      />
    </main>
  );
}
