-- Permiso de administrador para M.I.L.L. Ideas.
-- 1) Creá el usuario en Supabase → Authentication → Users con:
--    Email: chelitowan@hotmail.com
--    Password: la que elijas (guardala solo en tu gestor de contraseñas).
-- 2) Ejecutá este archivo en Supabase → SQL Editor.
-- No guarda contraseñas y se puede volver a ejecutar sin duplicar filas.

insert into public.admin_users (user_id)
select id
from auth.users
where lower(email) = lower('chelitowan@hotmail.com')
on conflict (user_id) do nothing;

-- Verificación: debe devolver es_admin = true.
select
  u.email,
  a.user_id is not null as es_admin
from auth.users u
left join public.admin_users a on a.user_id = u.id
where lower(u.email) = lower('chelitowan@hotmail.com');
