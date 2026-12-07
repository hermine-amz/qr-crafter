-- Tables des commandes et des questions envoyées depuis la landing page.
-- À coller une seule fois dans Supabase : SQL Editor > New query > Run.

create table if not exists public.commandes (
    id bigint generated always as identity primary key,
    created_at timestamptz not null default now(),
    reference text not null,
    pack text not null check (pack in ('digital', 'physical', 'premium')),
    couleur text,
    prix integer not null,
    nom text not null,
    telephone text not null,
    email text,
    pays text,
    ville text,
    souhaits text,
    note text,
    statut text not null default 'nouvelle' check (statut in ('nouvelle', 'confirmee', 'livree', 'annulee'))
);

create table if not exists public.questions (
    id bigint generated always as identity primary key,
    created_at timestamptz not null default now(),
    nom text not null,
    contact text not null,
    sujet text,
    message text not null,
    statut text not null default 'nouvelle' check (statut in ('nouvelle', 'repondue'))
);

alter table public.commandes enable row level security;
alter table public.questions enable row level security;

-- Les visiteurs peuvent seulement AJOUTER une commande ou une question (jamais lire celles des autres).
drop policy if exists "Visiteurs : ajouter une commande" on public.commandes;
create policy "Visiteurs : ajouter une commande" on public.commandes
    for insert to anon, authenticated
    with check (statut = 'nouvelle' and length(nom) between 2 and 80 and length(telephone) between 8 and 30);

drop policy if exists "Visiteurs : ajouter une question" on public.questions;
create policy "Visiteurs : ajouter une question" on public.questions
    for insert to anon, authenticated
    with check (statut = 'nouvelle' and length(message) between 5 and 2000);

-- Seul le compte administrateur (nfcrafter@gmail.com, comme dans l'application) lit et modifie.
drop policy if exists "Admin : lire les commandes" on public.commandes;
create policy "Admin : lire les commandes" on public.commandes
    for select to authenticated using ((auth.jwt() ->> 'email') = 'nfcrafter@gmail.com');
drop policy if exists "Admin : modifier les commandes" on public.commandes;
create policy "Admin : modifier les commandes" on public.commandes
    for update to authenticated using ((auth.jwt() ->> 'email') = 'nfcrafter@gmail.com');

drop policy if exists "Admin : lire les questions" on public.questions;
create policy "Admin : lire les questions" on public.questions
    for select to authenticated using ((auth.jwt() ->> 'email') = 'nfcrafter@gmail.com');
drop policy if exists "Admin : modifier les questions" on public.questions;
create policy "Admin : modifier les questions" on public.questions
    for update to authenticated using ((auth.jwt() ->> 'email') = 'nfcrafter@gmail.com');
