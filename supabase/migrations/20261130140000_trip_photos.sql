-- Travel Passport photo albums. One shared album per trip departure (trip_id + departure_date):
-- admin/staff upload photos; every member with a confirmed/completed booking on that departure
-- sees them when they tap the country stamp in their passport (dashboard.html).
-- Files live in the PRIVATE `trip-photos` bucket (photos of people) — the dashboard and admin
-- read them through short-lived signed URLs. Each photo is stored twice: full (≤2000px) + thumb (≤480px).

create table if not exists public.trip_photos (
  id             uuid primary key default gen_random_uuid(),
  trip_id        uuid not null references public.trips(id) on delete cascade,
  departure_date date not null,
  path           text not null,   -- full-size object in trip-photos: {trip_id}/{date}/{uuid}.jpg
  thumb_path     text,            -- {trip_id}/{date}/{uuid}_t.jpg
  caption        text,
  sort_order     integer not null default 0,
  created_at     timestamptz not null default now()
);
create index if not exists trip_photos_departure_idx on public.trip_photos (trip_id, departure_date, sort_order);

alter table public.trip_photos enable row level security;

drop policy if exists trip_photos_staff_all on public.trip_photos;
create policy trip_photos_staff_all on public.trip_photos
  for all to authenticated
  using (public.is_admin_or_staff()) with check (public.is_admin_or_staff());

drop policy if exists trip_photos_member_read on public.trip_photos;
create policy trip_photos_member_read on public.trip_photos
  for select to authenticated
  using (exists (
    select 1 from public.bookings b
    where b.member_id = auth.uid()
      and b.trip_id = trip_photos.trip_id
      and b.departure_date::date = trip_photos.departure_date
      and b.status in ('confirmed', 'completed')
  ));

-- Private bucket, images only, 10 MB cap (uploads are resized in the browser first).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('trip-photos', 'trip-photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "trip-photos staff all" on storage.objects;
create policy "trip-photos staff all" on storage.objects
  for all to authenticated
  using (bucket_id = 'trip-photos' and public.is_admin_or_staff())
  with check (bucket_id = 'trip-photos' and public.is_admin_or_staff());

-- Members may read a file only if it belongs to a photo row they can see (same booking rule).
drop policy if exists "trip-photos member read" on storage.objects;
create policy "trip-photos member read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'trip-photos'
    and exists (
      select 1 from public.trip_photos p
      join public.bookings b
        on b.trip_id = p.trip_id and b.departure_date::date = p.departure_date
      where (p.path = storage.objects.name or p.thumb_path = storage.objects.name)
        and b.member_id = auth.uid()
        and b.status in ('confirmed', 'completed')
    )
  );
