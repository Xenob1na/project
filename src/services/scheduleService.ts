import { supabase } from '@/lib/supabase';
import type { Lesson, LessonFormData, SchoolClass, Subject, Teacher } from '@/types';

type LessonRow = Omit<Lesson, 'class_name' | 'subject_name' | 'teacher_name'> & {
  classes: { name: string }[] | null;
  subjects: { name: string }[] | null;
  teachers: { name: string }[] | null;
};

function mapLesson(row: LessonRow): Lesson {
  return {
    ...row,
    class_name: row.classes?.[0]?.name ?? '',
    subject_name: row.subjects?.[0]?.name ?? null,
    teacher_name: row.teachers?.[0]?.name ?? null,
  };
}

export async function fetchClasses(): Promise<SchoolClass[]> {
  const { data, error } = await supabase
    .from('classes')
    .select('id, name, sort_order')
    .order('sort_order')
    .order('name');
  if (error) throw error;
  return (data ?? []) as SchoolClass[];
}

export async function fetchSubjects(): Promise<Subject[]> {
  const { data, error } = await supabase
    .from('subjects')
    .select('id, name')
    .order('name');
  if (error) throw error;
  return (data ?? []) as Subject[];
}

export async function fetchTeachers(): Promise<Teacher[]> {
  const { data, error } = await supabase
    .from('teachers')
    .select('id, name')
    .order('name');
  if (error) throw error;
  return (data ?? []) as Teacher[];
}

export async function fetchLessons(): Promise<Lesson[]> {
  const { data, error } = await supabase
    .from('lessons')
    .select('id, class_id, day_of_week, lesson_number, start_time, end_time, room, subject_id, teacher_id, classes(name), subjects(name), teachers(name)')
    .order('day_of_week')
    .order('lesson_number');
  if (error) throw error;
  return (data as LessonRow[]).map(mapLesson);
}

export async function createLesson(form: LessonFormData): Promise<Lesson> {
  const payload = {
    class_id: form.class_id,
    day_of_week: form.day_of_week,
    lesson_number: form.lesson_number,
    start_time: form.start_time || null,
    end_time: form.end_time || null,
    subject_id: form.subject_id || null,
    room: form.room || null,
    teacher_id: form.teacher_id || null,
  };
  const { data, error } = await supabase
    .from('lessons')
    .insert(payload)
    .select('id, class_id, day_of_week, lesson_number, start_time, end_time, room, subject_id, teacher_id, classes(name), subjects(name), teachers(name)')
    .maybeSingle();
  if (error) throw error;
  return mapLesson(data as LessonRow);
}

export async function updateLesson(id: string, form: LessonFormData): Promise<Lesson> {
  const payload = {
    class_id: form.class_id,
    day_of_week: form.day_of_week,
    lesson_number: form.lesson_number,
    start_time: form.start_time || null,
    end_time: form.end_time || null,
    subject_id: form.subject_id || null,
    room: form.room || null,
    teacher_id: form.teacher_id || null,
  };
  const { data, error } = await supabase
    .from('lessons')
    .update(payload)
    .eq('id', id)
    .select('id, class_id, day_of_week, lesson_number, start_time, end_time, room, subject_id, teacher_id, classes(name), subjects(name), teachers(name)')
    .maybeSingle();
  if (error) throw error;
  return mapLesson(data as LessonRow);
}

export async function deleteLesson(id: string): Promise<void> {
  const { error } = await supabase.from('lessons').delete().eq('id', id);
  if (error) throw error;
}

export async function verifyPassword(email: string, password: string): Promise<boolean> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return !error;
}
