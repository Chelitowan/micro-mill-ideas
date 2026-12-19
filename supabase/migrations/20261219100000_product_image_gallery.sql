alter table public.products
  add column if not exists images jsonb not null default '[]'::jsonb;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'products_images_limit'
      and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_images_limit
      check (
        case
          when jsonb_typeof(images) = 'array' then jsonb_array_length(images) <= 10
          else false
        end
      );
  end if;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 8388608, null)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admins upload product photos" on storage.objects;
create policy "Admins upload product photos"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'product-images'
  and public.is_admin()
);

drop policy if exists "Admins delete product photos" on storage.objects;
create policy "Admins delete product photos"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'product-images'
  and public.is_admin()
);
