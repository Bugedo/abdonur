# NEXT_STEPS — Abdonur v3.0 (estado al 2026-11-28)

Todo está **local y sin commitear**. Nada subido a producción.

## Qué incluye la v3.0
- **Abierto/cerrado manual por local** (además del horario automático): pausar 30 min / 1 h, cerrar hasta reabrir, abrir fuera de horario, volver al automático. Cada local solo controla el suyo (validado en servidor). El cliente ve "Cerrado momentáneamente · vuelve a abrir a las HH:MM".
  - `lib/branchOpenStatus.ts` (`getEffectiveBranchStatus`), `actions/setBranchStoreStatus.ts`, `components/admin/BranchStatusControl.tsx`.
- **Promos por día / sucursal / franja horaria / medio de pago**, con precio tachado y badge de condiciones. **No acumulables** (máx 1 promo, cantidad 1; validado en carrito y en servidor).
  - Migración `supabase/migrations/020_branch_manual_status_and_promos.sql`, `lib/productAvailability.ts`, `lib/promoRules.ts`, `components/ui/ProductPrice.tsx`.
  - San Vicente mié–dom efectivo: Docena árabes $17.000 (antes $22.000) · 2 docenas árabes $30.000 (antes $44.000).
  - Alta Córdoba lun–vie 11:30–15:00: lata gaseosa + 2 árabes $4.000.
  - Todas las sucursales, todos los días: docena + Coca 1,5 L $24.000 · docena + 2 Brahma $24.000 (**supuesto a confirmar**).
  - Alta Córdoba lunes efectivo: docena $15.000 (ya venía de la 019).
- **Panel de locales estilo PedidosYa** (mobile-first, pantalla completa): "Iniciar turno" (desbloquea sonido + pantalla siempre encendida), bottom nav Nuevos/En curso/Listos/Historial/Más, alarma en loop hasta atender, cronómetro con colores, "¿Llegás a esta dirección?" antes de **Confirmar** (paso obligatorio intacto), rechazo con motivo obligatorio, PWA instalable.

## Probar en local
1. Docker Desktop abierto → `supabase start` (Studio: http://127.0.0.1:54323).
2. `npm run dev` → menú: http://localhost:3000/sucursal/san-vicente/menu · panel: http://localhost:3000/admin/sucursal/san-vicente
3. `.env.development.local` apunta a la DB local y tiene `ADMIN_TESTING_MODE=true` (saltea login, SOLO local).
4. Nota: en la DB local se borró la policy `admin_users_self_read` (recursión infinita de RLS de la 001). No es un archivo del repo.
5. `npm run db:local:seed` copia sucursales/productos de prod, pero hoy las keys de `.env.local` dan 401 → hacer `vercel env pull` si se quiere paridad.

## Confirmar con el cliente antes de subir
- Super Promos de las gráficas: ¿todas las sucursales y todos los días?
- "Solo mediodía" en Alta Córdoba = 11:30–15:00.
- Promo de $4.000: ¿las 2 empanadas son árabes?
- No acumulables = 1 promo por pedido (cantidad 1).

## Deploy (orden obligatorio)
1. Aplicar en prod **019 y 020** (019 nunca se aplicó). Son aditivas.
2. Recién después pushear el código. Si el código sale antes, los selects de columnas nuevas fallan y **nadie puede pedir**.
3. Probar un pedido real y el toggle en una sucursal.

## Contraseñas más fáciles (mañana, fuera de horario)
- Viven en env vars (`ADMIN_PASSWORD_<SLUG>`, `ADMIN_SUPER_PASSWORD`), no en DB. No requiere código.
- Pasos: definir las nuevas → cambiar en Vercel (Production) y en `.env.local` → redeploy → actualizar `docs/CREDENCIALES_ADMIN.md` (gitignored) → avisar a cada local.
- Las sesiones abiertas siguen válidas 12 h, así que nadie queda afuera a mitad de turno. Rotar `ADMIN_SESSION_SECRET` solo si se quiere forzar el re-login.

## Presupuesto sugerido (referencia: impresoras = $400.000)
- Abierto/cerrado manual por local: ~$150.000
- Motor de promos (día/sucursal/franja/pago, tachado, no acumulables) + carga de 6 promos: ~$250.000
- Rework panel estilo PedidosYa (alarma, turnos, PWA, mobile): ~$350.000
- Total sugerido: **$750.000** (rango $650k–$850k). Carga/cambio de promos futuras: abono mensual o ~$25.000 por promo.

## Pendientes menores
- CartSummary no muestra el precio tachado por línea.
- Probar alarma/vibración/wake lock en un iPhone y un Android reales.

## Estado al 29/11/2026 (noche)
- v3.0 ONLINE en www.abdonur.com (migraciones 019+020 aplicadas en prod vía `supabase db query --linked`).
- Sesiones permanentes (400 días, se renuevan solas; se revocan al cambiar la contraseña del local).
- Contraseñas en prod = usuario + `1234` (cargadas en Vercel y redeployadas). Doc para el cliente: `docs/CREDENCIALES_ADMIN.docx` (gitignored).
- Siguiente: impresora → ver `docs/PLAN_IMPRESORA.md` (comprar 1 Xprinter 58 mm BT y probar con RawBT).
- 30/11: sin stock por producto y local ONLINE (migración 021 aplicada en prod; panel → aviso "N productos sin stock" / Más → Stock de productos).
- 30/11 (tarde): promos corregidas ONLINE (migración 022). Todas efectivo y árabes: lunes docena $17k / 2 docenas $30k (todas); mar/mié/jue/dom docena de 15 a $22k (todas; martes solo abren Marqués y Alberdi); lun–vie 11:30–15 lata + 2 $4k (solo Alta Córdoba); San Vicente docena + bebida a elección $24k (todos los días). Nuevo: `products.option_label/option_choices` para elegir bebida.
