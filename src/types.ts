export type Role = 'user' | 'admin';

export interface Profile {
  id: string;
  email: string;
  role: Role;
  created_at: string;
}

export interface SchoolClass {
  id: string;
  name: string;
  sort_order: number;
}

export interface Subject {
  id: string;
  name: string;
}

export interface Teacher {
  id: string;
  name: string;
}

export interface Lesson {
  id: string;
  class_id: string;
  day_of_week: number;
  lesson_number: number;
  start_time: string | null;
  end_time: string | null;
  room: string | null;
  subject_id: string | null;
  teacher_id: string | null;
  class_name: string;
  subject_name: string | null;
  teacher_name: string | null;
}

export interface LessonFormData {
  class_id: string;
  day_of_week: number;
  lesson_number: number;
  start_time: string;
  end_time: string;
  subject_id: string;
  room: string;
  teacher_id: string;
}

export const DAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт'];
export const DAYS_FULL = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница'];
export const MAX_LESSONS_PER_DAY = 8;
