# M.I.L.L. Ideas

Catálogo y registro de pedidos con React, Vite y Supabase.

## Desarrollo local

1. Instala Node.js LTS.
2. Desde esta carpeta, ejecuta `npm install`.
3. Ejecuta `npm run dev` y abre la URL que informa Vite.

Sin Supabase configurado, la web muestra un catálogo de demostración. No permite registrar
pedidos ni ingresar al panel.

## Configurar Supabase

1. Crea un proyecto en Supabase.
2. En **SQL Editor**, ejecuta el contenido de
   `supabase/migrations/20261129100000_secure_store.sql`.
   Si la base viene del esquema anterior (el catálogo muestra
   `column products.category does not exist`), ejecuta en su lugar
   `supabase/fix_all.sql`: borra el esquema viejo y ya incluye esta migración.
   Antes de hacerlo confirmá que no haya pedidos reales; en la reparación inicial
   había 0 pedidos y 0 items.
3. Ejecuta también `supabase/migrations/20261219100000_product_image_gallery.sql` en SQL Editor.
   Si el sitio ya estaba conectado a Supabase, aplica esta segunda migración para habilitar la
   galería y el almacenamiento de fotos.
4. Ejecuta `supabase/migrations/20261219110000_product_sections_and_deletion.sql` para habilitar
   la selección de sección y la eliminación de productos desde el panel.
5. Crea el usuario administrador desde **Authentication → Users**. Desactiva los registros
   públicos si no son necesarios.
6. En **SQL Editor**, asigna ese usuario como administrador ejecutando
   `supabase/admin_user.sql`. Ya incluye el correo `chelitowan@hotmail.com`
   y una consulta de verificación. Para usar otro correo, cambiá la dirección
   en ese archivo.

7. Copia `.env.example` a `.env.local` y completa:

   ```env
   VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
   VITE_SUPABASE_ANON_KEY=tu_clave_anon_o_publishable
   ```

   Usa únicamente la URL y la clave pública `anon`/`publishable` del proyecto. **Nunca** pongas
   `service_role`, claves secretas ni contraseñas en archivos `VITE_*`, en el repositorio o en el
   navegador.

8. Ejecuta `npm run dev`, inicia sesión desde el botón de copyright del pie de página y completa
   los precios restantes en Administración antes de aceptar pedidos reales.
   Los precios se cargan en formato argentino: `23.000` significa veintitrés mil y los decimales
   se escriben con coma (`23.000,50`). Para verificar la conversión, ejecuta `npm test`.

La migración inicial conserva los precios locales conocidos: producto 1 = 23, producto 6 = 4 y
producto 12 = 28. Los demás comienzan en 0 (se muestran como “Consultar precio”); actualízalos
desde el panel. El servidor calcula el total con los precios de la base de datos, no con los del
navegador.

## Publicar

- Configura `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` como variables de entorno de compilación
  en el proveedor de hosting. No subas `.env.local`.
- Verifica que el proyecto y el sitio usen HTTPS.
- Las tablas tienen RLS habilitado. Los pedidos solo se crean mediante la función validada
  `create_order`; el acceso administrativo requiere Supabase Auth y una fila en `admin_users`.
- La migración programa la eliminación diaria de pedidos con más de un año mediante `pg_cron`.
  Confirma que la extensión y el trabajo estén activos en el proyecto desplegado.
- Antes de abrir el formulario al público, configura límites antiabuso/CAPTCHA en Supabase o en
  el hosting. Las claves públicas del navegador no son secretas; la protección de datos depende
  de Auth, RLS y las funciones de base de datos.
- El nombre, teléfono y notas de los pedidos se guardan en la base de datos. El enlace a WhatsApp
  solo incluye una referencia aleatoria del pedido y los productos; no incluye esos datos
  personales.

Al iniciar la nueva versión, se eliminan del navegador las claves locales heredadas `mill-orders`
y `mill-admin-pass`. No se migran pedidos antiguos; los precios locales conocidos ya están en la
migración.

## Catálogo e imágenes

- El catálogo inicial y las imágenes de demostración están definidos en `src/data/products.js`.
- El catálogo se agrupa en secciones: Textil, Polímero, Cerámica, Metal y Otros. Las reglas están en `src/data/productGroups.js` y usan nombre, descripción y categoría, así que los productos nuevos se acomodan automáticamente. Si uno cae en una sección incorrecta, agregá su nombre exacto a `NAME_OVERRIDES` en ese archivo.
- Una vez conectado Supabase, el catálogo y sus precios se administran desde el panel.
- Las imágenes incluidas se resuelven desde `img/catalogo/`. Desde Administración podés elegir
  fotos de la galería del teléfono o archivos, con hasta 10 imágenes de 8 MB por producto. Las fotos
  cargadas se publican en el catálogo para que puedan verse desde cualquier dispositivo.
- Verifica el número de WhatsApp publicado antes del lanzamiento en `src/config.js`.
