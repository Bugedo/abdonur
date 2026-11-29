# Plan de implementación — Impresión de comandas (v3.1)

**Objetivo:** cuando el local toca **Confirmar pedido**, sale solo un ticket para preparar. Barato, en Android, sin pasos extra para el empleado.

## Solución elegida
**Impresora térmica 58 mm Bluetooth + app RawBT (Android) + la web actual.**
- Al tocar "Confirmar", la web arma la comanda en formato ESC/POS y se la pasa a RawBT, que imprime sin diálogo.
- El toque en "Confirmar" sirve como el gesto que Chrome exige, así que no hace falta ningún paso más.
- Botón **"Reimprimir"** en cada pedido por si falla el Bluetooth o se acaba el papel.
- No hay que desarrollar una app propia ni publicar nada en Play Store.

## Hardware por local (lo compra el cliente)
| Ítem | Precio aprox. (nov 2026) |
|---|---|
| Xprinter XP-58IIH (58 mm, Bluetooth + USB, ESC/POS) o similar | $45.000 – $60.000 |
| Rollos de papel térmico 58 mm (pack) | a cotizar en MercadoLibre |
| Celular Android que ya usan | — |

> Comprar un solo equipo primero y validar con él antes de comprar para todos. No sirve con iPhone.

## Ticket (comanda)
- Encabezado: local y **nº de pedido** en grande, fecha y hora.
- **DELIVERY / RETIRO**; si es delivery, dirección y nota.
- Ítems con cantidad (en grande) y gustos de "Armá tu docena".
- Pago: **EFECTIVO / TRANSFERENCIA**, total y "promo" si aplica.
- Nombre y teléfono del cliente.

## Etapas
1. **Prueba técnica (1 local, 1 impresora):** confirmar que Chrome + RawBT imprimen sin diálogo al confirmar, que la ñ y los acentos salen bien y que el ancho es de 32 caracteres.
2. **Desarrollo:**
   - Generador de ticket ESC/POS en `lib/printTicket.ts`, con tests.
   - Impresión al confirmar en `OrderCard`, más el botón "Reimprimir".
   - Ajuste por local en el panel ("Más" → Impresora: activar, prueba de impresión, copias 1/2).
   - Evitar doble impresión del mismo pedido.
3. **Instalación guiada por local:**
   - Emparejar la impresora por Bluetooth.
   - Instalar RawBT y elegir 58 mm.
   - Quitar la optimización de batería de RawBT y de Chrome.
   - Hacer un ticket de prueba.
   - Entregar un instructivo de 1 página con fotos.
4. **Plan B (solo si la etapa 1 falla):** una app Android mínima (Capacitor) que imprime sola por Bluetooth. Se presupuesta aparte.

## Riesgos y cómo se cubren
- **La impresora se duerme o se desconecta:** RawBT reintenta, y está el botón Reimprimir.
- **Pantalla apagada:** el panel ya mantiene la pantalla encendida con "Iniciar turno".
- **RawBT gratis imprime una leyenda chica en el ticket:** la licencia cuesta ~USD 1 por mes por celular y la paga el cliente si le molesta.
- **Pedidos confirmados desde otro dispositivo:** se imprimen en el celular que tocó "Confirmar".

## Presupuesto
- Desarrollo e instalación: **$400.000** (ya presupuestado), hardware aparte.
- Plazo estimado: 1 semana desde que llega la primera impresora.
