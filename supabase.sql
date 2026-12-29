-- À exécuter dans Supabase > SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null,
 role text not null check (role in ('coach','student')),
 created_at timestamptz not null default now()
);
create table if not exists public.sessions (
 id uuid primary key default gen_random_uuid(),
 title text not null,
 body text not null,
 session_date date,
 status text not null default 'PUBLIÉE',
 created_by uuid not null references public.profiles(id),
 created_at timestamptz not null default now()
);
create table if not exists public.feedback (
 id uuid primary key default gen_random_uuid(),
 session_id uuid not null references public.sessions(id) on delete cascade,
 student_id uuid not null references public.profiles(id),
 comment text not null default '',
 difficulty int not null check (difficulty between 1 and 10),
 pain text not null default 'Aucune',
 created_at timestamptz not null default now()
);

-- Crée automatiquement le profil après l'inscription Auth, même si l'e-mail doit être confirmé.
create or replace function public.create_profile_for_new_user()
returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into public.profiles(id, display_name, role)
 values (
   new.id,
   coalesce(new.raw_user_meta_data->>'display_name','Utilisateur'),
   case when new.raw_user_meta_data->>'role'='coach' then 'coach' else 'student' end
 )
 on conflict (id) do nothing;
 return new;
end;
$$;
drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
 after insert on auth.users
 for each row execute procedure public.create_profile_for_new_user();
alter table public.profiles enable row level security;
alter table public.sessions enable row level security;
alter table public.feedback enable row level security;

-- Espace privé à deux : seuls les comptes déclarés dans profiles accèdent aux données.
create or replace function public.is_member() returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.profiles where id=auth.uid())
$$;
create or replace function public.is_coach() returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.profiles where id=auth.uid() and role='coach')
$$;
create policy "members read profiles" on public.profiles for select using (public.is_member());
create policy "users insert own profile" on public.profiles for insert with check (id=auth.uid());
create policy "members read sessions" on public.sessions for select using (public.is_member());
create policy "coach creates sessions" on public.sessions for insert with check (public.is_coach() and created_by=auth.uid());
create policy "coach updates sessions" on public.sessions for update using (public.is_coach()) with check (public.is_coach());
create policy "members read feedback" on public.feedback for select using (public.is_member());
create policy "student sends own feedback" on public.feedback for insert with check (student_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='student'));
alter publication supabase_realtime add table public.sessions;
alter publication supabase_realtime add table public.feedback;

-- Important : crée les deux comptes via l'application, puis leurs lignes profiles.
-- Pour plus de sécurité, utilise des mots de passe distincts et ne partage jamais la clé service_role.
