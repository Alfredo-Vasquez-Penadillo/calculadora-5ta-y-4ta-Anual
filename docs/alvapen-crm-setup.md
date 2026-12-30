# Configurar el CRM privado de ALVAPEN

Esta primera entrega añade clientes y tareas compartidos por el equipo. La página `crm.html` no contiene datos de ejemplo: antes de usarla hay que conectarla a un proyecto Supabase propio. No pegues claves SOL, contraseñas ni la llave `service_role` en este repositorio.

## 1. Crear el proyecto y limitar el acceso

1. Crea un proyecto Supabase para el estudio y guarda la URL del proyecto.
2. En Authentication, desactiva el registro público. El administrador invitará a cada integrante.
3. En Authentication → URL Configuration, configura como `Site URL` y agrega a `Redirect URLs` esta dirección exacta: `https://alfredo-vasquez-penadillo.github.io/calculadora-5ta-y-4ta-Anual/crm.html`. El inicio por enlace usa la URL de la página actual.
4. En SQL Editor, ejecuta el archivo `supabase/migrations/20261230000100_alvapen_crm.sql`.

Para que el CRM reciba un código de seis dígitos, conecta primero un SMTP propio y, en Authentication → Email Templates → Magic Link, usa `{{ .Token }}` en el cuerpo. Con el correo predeterminado, Supabase envía enlaces. El límite predeterminado permite solicitar un correo de acceso cada 60 segundos. El CRM también permite crear o recuperar una contraseña mediante el enlace de recuperación.

La migración habilita Row Level Security y limita las tablas a usuarios activos de `studio_members`. Los contadores pueden leer y editar los registros del equipo; solo un administrador puede cambiar miembros o borrar clientes y tareas.

## 2. Dar de alta al primer administrador

1. Invita tu correo desde Authentication → Users → Invite user y acepta la invitación.
2. Copia el UUID del usuario creado.
3. Como administrador del proyecto, ejecuta en SQL Editor (reemplaza el UUID y el nombre):

```sql
insert into public.studio_members (user_id, display_name, role)
values ('UUID-DEL-USUARIO', 'Administrador ALVAPEN', 'admin');
```

Para el equipo: invita cada correo desde Authentication y añade su UUID a `studio_members` con `role = 'accountant'`. No compartas una misma cuenta entre personas.

## 3. Conectar la interfaz

En `assets/alvapen-crm-config.js`, completa únicamente `supabaseUrl` y `publishableKey` con los valores públicos del proyecto. Supabase permite usar una llave publicable en el navegador cuando cada tabla está protegida por RLS. Nunca pongas una llave `secret` o `service_role` en la interfaz ni en el repositorio.

Si todavía no tienes un proyecto Supabase, deja los campos vacíos. `crm.html` mostrará una guía de configuración y no intentará abrir datos.

## 4. Alcance de esta entrega

- Inicio por contraseña o código de seis dígitos enviado al correo de integrantes existentes.
- Alta y búsqueda de clientes; alta y seguimiento de tareas.
- Asignación de tareas y clientes a integrantes activos.
- Resumen de clientes, tareas abiertas y fechas cercanas.
- Políticas RLS para miembros activos y permisos de administrador.

## Pendiente para etapas siguientes

- Flujo de invitación y administración de miembros desde la interfaz.
- Historial de cambios, reportes descargables y alertas por correo.
- Conectores SIRE, comprobantes, Buzón SOL y SUNAFIL.
- Revisión de seguridad y pruebas de políticas en un proyecto de staging antes de usar datos reales.

La interfaz no guarda credenciales tributarias. Las integraciones se deben implementar en funciones de servidor, con permisos del contribuyente y las credenciales que correspondan a cada servicio.

