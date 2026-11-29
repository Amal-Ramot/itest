-- סכמת מסד הנתונים לממשק שיבוץ בחינות iTest
-- להרצה ב-Supabase: SQL Editor -> New query -> הדבקה -> Run

create table if not exists public.teachers (
  id text primary key,
  name text not null,
  subject text not null default '',
  email text
);

create table if not exists public.rooms (
  id text primary key,
  name text not null,
  computers int not null default 30
);

create table if not exists public.exams (
  id text primary key,
  title text not null,
  subject text not null default '',
  duration_min int not null default 90,
  code text,
  color text not null default '#6366f1'
);

create table if not exists public.classes (
  id text primary key,
  name text not null,
  grade text not null default '',
  homeroom_teacher_id text references public.teachers(id) on delete set null
);

create table if not exists public.students (
  id text primary key,
  first_name text not null,
  last_name text not null default '',
  id_number text not null default '',
  class_id text not null references public.classes(id) on delete cascade,
  extra_time int not null default 0,
  notes text
);

create table if not exists public.sessions (
  id text primary key,
  exam_id text not null references public.exams(id) on delete cascade,
  date date not null,
  start text not null,
  room_id text,
  proctor_ids text[] not null default '{}',
  class_ids text[] not null default '{}',
  extra_student_ids text[] not null default '{}',
  excluded_student_ids text[] not null default '{}',
  notes text
);

create index if not exists sessions_date_idx on public.sessions(date);
create index if not exists students_class_idx on public.students(class_id);

-- אבטחה: רק משתמשים מחוברים (צוות בית הספר) יכולים לקרוא ולכתוב.
-- הנתונים כוללים פרטים אישיים של תלמידים — אין לפתוח גישה ל-anon!
do $$
declare t text;
begin
  foreach t in array array['teachers','rooms','exams','classes','students','sessions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "staff full access" on public.%I', t);
    execute format(
      'create policy "staff full access" on public.%I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- הרשאות גישה לטבלאות למשתמשים מחוברים בלבד (בפרויקטים חדשים הן לא ניתנות אוטומטית)
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.teachers, public.rooms, public.exams, public.classes, public.students, public.sessions
  to authenticated;
revoke all on
  public.teachers, public.rooms, public.exams, public.classes, public.students, public.sessions
  from anon;

-- עדכונים בזמן אמת בין כמה משתמשים במקביל
do $$
declare t text;
begin
  foreach t in array array['teachers','rooms','exams','classes','students','sessions'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;
