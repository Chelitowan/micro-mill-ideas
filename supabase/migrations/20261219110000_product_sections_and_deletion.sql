alter table public.products
  add column if not exists product_group text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'products_product_group_valid'
      and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_product_group_valid
      check (
        product_group is null
        or product_group in ('textil', 'polimero', 'ceramica', 'metal', 'otros')
      );
  end if;
end $$;

grant delete on table public.products to authenticated;

drop policy if exists "admins delete products" on public.products;
create policy "admins delete products"
on public.products
for delete
to authenticated
using (public.is_admin());
