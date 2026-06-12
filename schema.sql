-- Exécutez ce script dans l'éditeur SQL de votre projet Supabase
-- (Supabase Dashboard > SQL Editor)

-- Table des flashcards
create table public.flashcards (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null default auth.uid(),
  question text not null,
  answer text not null,
  deck text default 'General',
  known boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Index pour les requêtes par utilisateur
create index idx_flashcards_user_id on public.flashcards(user_id);

-- Sécurité niveau ligne (RLS)
alter table public.flashcards enable row level security;

-- Politiques RLS
create policy "Les utilisateurs peuvent voir leurs propres flashcards"
  on public.flashcards for select
  using (auth.uid() = user_id);

create policy "Les utilisateurs peuvent creer leurs propres flashcards"
  on public.flashcards for insert
  with check (auth.uid() = user_id);

create policy "Les utilisateurs peuvent modifier leurs propres flashcards"
  on public.flashcards for update
  using (auth.uid() = user_id);

create policy "Les utilisateurs peuvent supprimer leurs propres flashcards"
  on public.flashcards for delete
  using (auth.uid() = user_id);
