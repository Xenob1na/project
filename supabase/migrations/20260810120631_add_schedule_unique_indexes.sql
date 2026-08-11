/*
# Add lookup uniqueness for schedule imports

## Overview
Adds unique indexes on subject and teacher names so Excel imports can safely
reuse existing dictionary records without creating duplicates.

## Modified Tables
- `subjects`: unique index on `name`.
- `teachers`: unique index on `name`.

## Security
No access rules change. Existing RLS policies remain in place.
*/

CREATE UNIQUE INDEX IF NOT EXISTS idx_subjects_name_unique ON subjects(name);
CREATE UNIQUE INDEX IF NOT EXISTS idx_teachers_name_unique ON teachers(name);