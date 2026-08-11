import { createClient } from "npm:@supabase/supabase-js@2.57.4";
import * as XLSX from "npm:xlsx@0.18.5";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const DAY_MAP: Record<string, number> = {
  "понедельник": 0, "пн": 0,
  "вторник": 1, "вт": 1,
  "среда": 2, "среду": 2, "ср": 2,
  "четверг": 3, "чт": 3,
  "пятница": 4, "пт": 4,
};

const MAX_LESSONS = 8;

interface ParsedLesson {
  className: string;
  dayOfWeek: number;
  lessonNumber: number;
  startTime: string | null;
  endTime: string | null;
  subjectName: string;
  room: string | null;
  teacherName: string | null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return jsonError("Missing auth header", 401);
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !userData.user) {
      return jsonError("Unauthorized", 401);
    }

    const userId = userData.user.id;
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .maybeSingle();

    if (!profile || profile.role !== "admin") {
      return jsonError("Forbidden: admin role required", 403);
    }

    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return jsonError("No file provided", 400);
    }

    const buf = await file.arrayBuffer();
    const workbook = XLSX.read(buf, { type: "array" });

    const parsedLessons: ParsedLesson[] = [];

    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      const rows: string[][] = XLSX.utils.sheet_to_json(sheet, {
        header: 1,
        defval: "",
        blankrows: false,
      });

      if (rows.length < 2) continue;

      const dayOfWeek = DAY_MAP[sheetName.trim().toLowerCase()];
      const effectiveDay = dayOfWeek !== undefined ? dayOfWeek : parseDayFromRows(rows);
      if (effectiveDay < 0 || effectiveDay > 4) continue;

      for (let r = 1; r < rows.length; r++) {
        const row = rows[r].map((c) => String(c ?? "").trim());
        if (!row[0]) continue;

        const className = row[0];
        for (let c = 1; c <= MAX_LESSONS && c < row.length; c++) {
          const cell = row[c];
          if (!cell) continue;

          const { subject, room, teacher, startTime, endTime } = parseLessonCell(cell);
          if (!subject) continue;

          parsedLessons.push({
            className,
            dayOfWeek: effectiveDay,
            lessonNumber: c,
            startTime,
            endTime,
            subjectName: subject,
            room,
            teacherName: teacher,
          });
        }
      }
    }

    if (parsedLessons.length === 0) {
      return jsonError("No lessons found in the uploaded file", 400);
    }

    const classNames = [...new Set(parsedLessons.map((l) => l.className))];
    const subjectNames = [...new Set(parsedLessons.map((l) => l.subjectName))];
    const teacherNames = [...new Set(parsedLessons.filter((l) => l.teacherName).map((l) => l.teacherName!))];

    // Upsert classes
    for (const name of classNames) {
      await supabase.from("classes").upsert(
        { name, sort_order: 0 },
        { onConflict: "name" },
      );
    }

    // Upsert subjects
    for (const name of subjectNames) {
      await supabase.from("subjects").upsert(
        { name },
        { onConflict: "name" },
      );
    }

    // Upsert teachers
    for (const name of teacherNames) {
      await supabase.from("teachers").upsert(
        { name },
        { onConflict: "name" },
      );
    }

    // Fetch IDs
    const { data: classes } = await supabase.from("classes").select("id, name");
    const { data: subjects } = await supabase.from("subjects").select("id, name");
    const { data: teachers } = await supabase.from("teachers").select("id, name");

    const classMap = new Map((classes ?? []).map((c) => [c.name, c.id]));
    const subjectMap = new Map((subjects ?? []).map((s) => [s.name, s.id]));
    const teacherMap = new Map((teachers ?? []).map((t) => [t.name, t.id]));

    // Delete existing lessons for affected classes
    const classIds = [...classMap.values()].filter((id) =>
      classIdsForNames(classNames, classMap).includes(id),
    );
    if (classIds.length > 0) {
      await supabase.from("lessons").delete().in("class_id", classIds);
    }

    // Insert new lessons
    const lessonRows = parsedLessons.map((l) => ({
      class_id: classMap.get(l.className),
      day_of_week: l.dayOfWeek,
      lesson_number: l.lessonNumber,
      start_time: l.startTime,
      end_time: l.endTime,
      subject_id: subjectMap.get(l.subjectName),
      room: l.room,
      teacher_id: l.teacherName ? teacherMap.get(l.teacherName) : null,
    })).filter((r) => r.class_id && r.subject_id);

    const { error: insertError } = await supabase
      .from("lessons")
      .insert(lessonRows);

    if (insertError) {
      console.error('Failed to insert lessons', insertError);
      return jsonError('Не удалось сохранить расписание', 500);
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: `Загружено ${parsedLessons.length} уроков для ${classNames.length} классов`,
        classesCount: classNames.length,
        lessonsCount: parsedLessons.length,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    return jsonError(err.message || "Internal server error", 500);
  }
});

function jsonError(message: string, status: number): Response {
  return new Response(
    JSON.stringify({ error: message }),
    { status, headers: { ...corsHeaders, "Content-Type": "application/json" } },
  );
}

function classIdsForNames(names: string[], map: Map<string, string>): string[] {
  return names.map((n) => map.get(n)).filter((id): id is string => !!id);
}

function parseDayFromRows(rows: string[][]): number {
  if (rows.length > 0 && rows[0].length > 0) {
    const dayKey = rows[0][0].trim().toLowerCase();
    if (DAY_MAP[dayKey] !== undefined) return DAY_MAP[dayKey];
  }
  return 0;
}

function parseLessonCell(cell: string): {
  subject: string;
  room: string | null;
  teacher: string | null;
  startTime: string | null;
  endTime: string | null;
} {
  let subject = cell;
  let room: string | null = null;
  let teacher: string | null = null;
  let startTime: string | null = null;
  let endTime: string | null = null;

  const timeMatch = cell.match(/(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})/);
  if (timeMatch) {
    startTime = timeMatch[1];
    endTime = timeMatch[2];
    subject = subject.replace(timeMatch[0], "").trim();
  }

  const roomMatch = subject.match(/(?:^|\s)(?:каб\.?|к\.|каб|к)\s*(\d+[А-Яа-я]?)/i);
  if (roomMatch) {
    room = roomMatch[1];
    subject = subject.replace(roomMatch[0], "").trim();
  } else {
    const bareRoomMatch = subject.match(/\((\d+[А-Яа-я]?)\)/);
    if (bareRoomMatch) {
      room = bareRoomMatch[1];
      subject = subject.replace(bareRoomMatch[0], "").trim();
    }
  }

  const parts = subject.split(/[,;]/).map((p) => p.trim()).filter((p) => p);
  if (parts.length >= 2) {
    teacher = parts[parts.length - 1];
    subject = parts.slice(0, -1).join(", ").trim();
  }

  subject = subject.replace(/\s+/g, " ").trim();
  return { subject, room, teacher, startTime, endTime };
}
