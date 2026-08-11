/*
# School Schedule — Core Schema

## Overview
Creates the full data model for a dynamic school schedule application:
users with roles (user/admin), classes, subjects, teachers, and lessons.
All tables have Row Level Security enabled.

## New Tables

1. **profiles**
   - `id` (uuid, PK, references auth.users) — one row per authenticated user
   - `email` (text) — denormalized for convenience
   - `role` (text, default 'user') — 'user' or 'admin'
   - `created_at` (timestamptz)

2. **classes**
   - `id` (uuid, PK)
   - `name` (text, unique) — e.g. "1А", "5Б", "11"
   - `sort_order` (int, default 0) — for display ordering
   - `created_at` (timestamptz)

3. **subjects**
   - `id` (uuid, PK)
   - `name` (text) — e.g. "Математика"
   - `created_at` (timestamptz)

4. **teachers**
   - `id` (uuid, PK)
   - `name` (text) — e.g. "Иванова М.С."
   - `created_at` (timestamptz)

5. **lessons**
   - `id` (uuid, PK)
   - `class_id` (uuid, FK → classes, ON DELETE CASCADE)
   - `day_of_week` (int, 0–5; 0=Mon … 5=Sat)
   - `lesson_number` (int, 1-based period number)
   - `start_time` (time)
   - `end_time` (time)
   - `subject_id` (uuid, FK → subjects, ON DELETE SET NULL)
   - `room` (text, nullable) — cabinet/classroom
   - `teacher_id` (uuid, FK → teachers, ON DELETE SET NULL)
   - `created_at` (timestamptz)
   - Unique constraint on (class_id, day_of_week, lesson_number) to prevent duplicates

## Security (RLS)

- **profiles**: each user can read/update only their own profile. INSERT is handled
  by the trigger, so we allow INSERT only for the owner.
- **classes, subjects, teachers, lessons**: SELECT is public (anon + authenticated)
  so the schedule is visible to everyone, including logged-out visitors. All writes
  (INSERT/UPDATE/DELETE) are restricted to admins. Admin status is checked via
  `auth.uid() IN (SELECT id FROM profiles WHERE role = 'admin')`.

## Triggers

- **handle_new_user**: automatically creates a profile row when a new auth.users
  row is inserted (on signup). Defaults role to 'user'.

## Important Notes

1. The schedule data (classes, subjects, teachers, lessons) is intentionally
   public-readable so visitors can view the schedule without logging in.
2. Only authenticated admins can modify schedule data.
3. The unique constraint on lessons prevents duplicate entries for the same
   class/day/period; the Excel upload edge function replaces all lessons for
   a class before inserting new ones.
*/

-- =========================================================
-- 1. profiles
-- =========================================================
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
CREATE POLICY "profiles_select_own" ON profiles FOR SELECT
  TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
CREATE POLICY "profiles_insert_own" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- =========================================================
-- 2. classes
-- =========================================================
CREATE TABLE IF NOT EXISTS classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE classes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "classes_select_all" ON classes;
CREATE POLICY "classes_select_all" ON classes FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "classes_insert_admin" ON classes;
CREATE POLICY "classes_insert_admin" ON classes FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );

DROP POLICY IF EXISTS "classes_update_admin" ON classes;
CREATE POLICY "classes_update_admin" ON classes FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );

DROP POLICY IF EXISTS "classes_delete_admin" ON classes;
CREATE POLICY "classes_delete_admin" ON classes FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );

-- =========================================================
-- 3. subjects
-- =========================================================
CREATE TABLE IF NOT EXISTS subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "subjects_select_all" ON subjects;
CREATE POLICY "subjects_select_all" ON subjects FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "subjects_insert_admin" ON subjects;
CREATE POLICY "subjects_insert_admin" ON subjects FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );

DROP POLICY IF EXISTS "subjects_update_admin" ON subjects;
CREATE POLICY "subjects_update_admin" ON subjects FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );

DROP POLICY IF EXISTS "subjects_delete_admin" ON subjects;
CREATE POLICY "subjects_delete_admin" ON subjects FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );

-- =========================================================
-- 4. teachers
-- =========================================================
CREATE TABLE IF NOT EXISTS teachers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "teachers_select_all" ON teachers;
CREATE POLICY "teachers_select_all" ON teachers FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "teachers_insert_admin" ON teachers;
CREATE POLICY "teachers_insert_admin" ON teachers FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );

DROP POLICY IF EXISTS "teachers_update_admin" ON teachers;
CREATE POLICY "teachers_update_admin" ON teachers FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );

DROP POLICY IF EXISTS "teachers_delete_admin" ON teachers;
CREATE POLICY "teachers_delete_admin" ON teachers FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );

-- =========================================================
-- 5. lessons
-- =========================================================
CREATE TABLE IF NOT EXISTS lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id uuid NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  day_of_week int NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 5),
  lesson_number int NOT NULL CHECK (lesson_number >= 1 AND lesson_number <= 20),
  start_time time,
  end_time time,
  subject_id uuid REFERENCES subjects(id) ON DELETE SET NULL,
  room text,
  teacher_id uuid REFERENCES teachers(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE (class_id, day_of_week, lesson_number)
);

ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "lessons_select_all" ON lessons;
CREATE POLICY "lessons_select_all" ON lessons FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "lessons_insert_admin" ON lessons;
CREATE POLICY "lessons_insert_admin" ON lessons FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );

DROP POLICY IF EXISTS "lessons_update_admin" ON lessons;
CREATE POLICY "lessons_update_admin" ON lessons FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );

DROP POLICY IF EXISTS "lessons_delete_admin" ON lessons;
CREATE POLICY "lessons_delete_admin" ON lessons FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );

-- =========================================================
-- Indexes
-- =========================================================
CREATE INDEX IF NOT EXISTS idx_lessons_class_day ON lessons(class_id, day_of_week);
CREATE INDEX IF NOT EXISTS idx_lessons_day ON lessons(day_of_week);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);

-- =========================================================
-- Trigger: auto-create profile on signup
-- =========================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (NEW.id, NEW.email);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();