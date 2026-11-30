import { supabaseAdmin } from '@/lib/supabaseServer';
import { quoteDeliveryForBranch } from '@/lib/deliveryQuoteServer';
import { CartItem, DeliveryMethod, PaymentMethod } from '@/types';
import { findPromoViolation } from '@/lib/promoRules';
import { getOutOfStockProducts } from '@/lib/branchStock';
import { findOutOfStockItemName } from '@/lib/branchStockRules';
import { getArgentinaMinutes, getArgentinaWeekday, isProductAvailable } from '@/lib/productAvailability';

export interface BaseCreateOrderInput {
  branchId: string;
  customerName: string;
  notes: string;
  deliveryMethod: DeliveryMethod;
  address: string;
  paymentMethod: PaymentMethod;
  items: CartItem[];
  /** Pre-validated quote (public checkout flow) */
  deliveryFee?: number;
  deliveryDistanceKm?: number | null;
  /** When no prior quote and coords exist, compute server-side (e.g. admin) */
  deliveryDestinationLat?: number | null;
  deliveryDestinationLng?: number | null;
}

export interface CreateOrderResult {
  success: boolean;
  orderId?: string;
  error?: string;
  itemsSubtotal?: number;
  deliveryFee?: number;
  totalPrice?: number;
  deliveryDistanceKm?: number | null;
}

export function validateCreateOrderInput(input: BaseCreateOrderInput): CreateOrderResult | null {
  if (!input.customerName.trim()) {
    return { success: false, error: 'El nombre es obligatorio.' };
  }

  if (input.deliveryMethod === 'delivery' && !input.address.trim()) {
    return { success: false, error: 'La dirección es obligatoria para envío a domicilio.' };
  }

  if (input.items.length === 0) {
    return { success: false, error: 'El carrito está vacío.' };
  }

  return null;
}

// A combo line (e.g. "Armá tu Docena") is one cart item whose unitPrice is the
// combo product's own price times how many dozens the customer picked — there's
// no separate "quantity" field for dozens, so we accept any integer multiplier
// in this range rather than trusting the client-submitted price outright.
const MAX_COMBO_MULTIPLIER = 20;
const MAX_ITEM_QUANTITY = 500;
const PRICE_EPSILON = 0.01;

interface RepricedItem {
  product_id: string;
  quantity: number;
  unit_price: number;
}

type RepriceResult =
  | { ok: true; items: RepricedItem[]; itemsSubtotal: number }
  | { ok: false; error: string };

interface ProductAvailabilityContext {
  branchSlug: string;
  weekday: number;
  minutes: number;
  paymentMethod: PaymentMethod;
}

/**
 * Re-derives every line's price from the current `products` table instead of
 * trusting the client-submitted CartItem prices, which are fully attacker-
 * controlled (a forged server-action call can set any product.price/unitPrice).
 */
async function repriceItems(
  items: CartItem[],
  branchId: string,
  availabilityContext: ProductAvailabilityContext
): Promise<RepriceResult> {
  for (const item of items) {
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > MAX_ITEM_QUANTITY) {
      return { ok: false, error: 'Cantidad de producto inválida.' };
    }
  }

  const productIds = [...new Set(items.map((item) => item.product.id))];
  const { data: products, error } = await supabaseAdmin
    .from('products')
    .select('id, price, is_active, available_branch_slugs, available_weekdays, allowed_payment_methods, is_promo, available_time_from, available_time_to, option_label, option_choices')
    .in('id', productIds);

  if (error || !products) {
    return { ok: false, error: 'No se pudieron validar los productos. Intentá de nuevo.' };
  }

  const productById = new Map(products.map((p) => [p.id, p]));

  const outOfStock = await getOutOfStockProducts([branchId]);
  const outOfStockName = findOutOfStockItemName(items, outOfStock);
  if (outOfStockName) {
    return { ok: false, error: `${outOfStockName} se quedó sin stock en este local. Sacalo del pedido para continuar.` };
  }

  const promoViolation = findPromoViolation(
    items.map((item) => ({ quantity: item.quantity, product: { is_promo: productById.get(item.product.id)?.is_promo } }))
  );
  if (promoViolation) return { ok: false, error: promoViolation };

  const repriced: RepricedItem[] = [];
  let itemsSubtotal = 0;

  for (const item of items) {
    const dbProduct = productById.get(item.product.id);
    if (!dbProduct || !dbProduct.is_active) {
      return { ok: false, error: 'Uno de los productos ya no está disponible. Actualizá el carrito.' };
    }

    if (!isProductAvailable(dbProduct, availabilityContext)) {
      return {
        ok: false,
        error: 'Uno de los productos no está disponible para esta sucursal, día, horario o forma de pago. Actualizá el carrito.',
      };
    }

    let unitPrice = dbProduct.price;

    const choices: string[] | null = dbProduct.option_choices?.length ? dbProduct.option_choices : null;
    if (choices) {
      const label = dbProduct.option_label ?? 'Opción';
      const validDetails = choices.map((c) => `${label}: ${c}`);
      if (!item.comboDetail || !validDetails.includes(item.comboDetail)) {
        return { ok: false, error: `Elegí ${label.toLowerCase()} para la promo. Actualizá el carrito.` };
      }
      itemsSubtotal += unitPrice * item.quantity;
      repriced.push({ product_id: item.product.id, quantity: item.quantity, unit_price: unitPrice });
      continue;
    }

    if (item.comboDetail) {
      const claimedMultiplier = item.unitPrice != null ? item.unitPrice / dbProduct.price : 1;
      const multiplier = Math.round(claimedMultiplier);
      const isValidMultiplier =
        multiplier >= 1 &&
        multiplier <= MAX_COMBO_MULTIPLIER &&
        Math.abs(dbProduct.price * multiplier - (item.unitPrice ?? dbProduct.price)) < PRICE_EPSILON;

      if (!isValidMultiplier) {
        return { ok: false, error: 'El precio de un combo no es válido. Actualizá el carrito.' };
      }
      unitPrice = dbProduct.price * multiplier;
    }

    itemsSubtotal += unitPrice * item.quantity;
    repriced.push({ product_id: item.product.id, quantity: item.quantity, unit_price: unitPrice });
  }

  return { ok: true, items: repriced, itemsSubtotal };
}

async function resolveDeliveryPricing(input: BaseCreateOrderInput): Promise<
  | { ok: true; fee: number; distanceKm: number | null }
  | { ok: false; error: string }
> {
  if (input.deliveryMethod !== 'delivery') {
    return { ok: true, fee: 0, distanceKm: null };
  }

  if (input.deliveryFee !== undefined) {
    return {
      ok: true,
      fee: input.deliveryFee,
      distanceKm: input.deliveryDistanceKm ?? null,
    };
  }

  const lat = input.deliveryDestinationLat;
  const lng = input.deliveryDestinationLng;
  if (lat != null && lng != null && Number.isFinite(lat) && Number.isFinite(lng)) {
    const q = await quoteDeliveryForBranch(input.branchId, lat, lng);
    if (!q.ok) return { ok: false, error: q.error };
    return { ok: true, fee: q.feeARS, distanceKm: q.distanceKm };
  }

  return { ok: true, fee: 0, distanceKm: null };
}

export async function createOrderRecord(input: BaseCreateOrderInput): Promise<CreateOrderResult> {
  const { data: branch, error: branchError } = await supabaseAdmin
    .from('branches')
    .select('slug')
    .eq('id', input.branchId)
    .single();

  if (branchError || !branch?.slug) {
    return { success: false, error: 'Sucursal no encontrada.' };
  }

  const repriced = await repriceItems(input.items, input.branchId, {
    branchSlug: branch.slug,
    weekday: getArgentinaWeekday(new Date()),
    minutes: getArgentinaMinutes(new Date()),
    paymentMethod: input.paymentMethod,
  });
  if (!repriced.ok) {
    return { success: false, error: repriced.error };
  }
  const { itemsSubtotal } = repriced;

  const delivery = await resolveDeliveryPricing(input);
  if (!delivery.ok) {
    return { success: false, error: delivery.error };
  }

  const totalPrice = itemsSubtotal + delivery.fee;

  const comboLines = input.items
    .filter((item) => item.comboDetail)
    .map((item) => `${item.product.name}: ${item.comboDetail}`);
  const mergedNotes = [input.notes.trim(), comboLines.length ? `Detalle combos: ${comboLines.join(' | ')}` : '']
    .filter(Boolean)
    .join('\n');

  const { data: order, error: orderError } = await supabaseAdmin
    .from('orders')
    .insert({
      branch_id: input.branchId,
      customer_name: input.customerName.trim(),
      notes: mergedNotes,
      delivery_method: input.deliveryMethod,
      address: input.deliveryMethod === 'delivery' ? input.address.trim() : '',
      payment_method: input.paymentMethod,
      total_price: totalPrice,
      delivery_fee: delivery.fee,
      delivery_distance_km: delivery.distanceKm,
      status: 'new',
    })
    .select('id')
    .single();

  if (orderError || !order) {
    console.error('Error creating order:', orderError?.message);
    return { success: false, error: 'Error al crear el pedido. Intentá de nuevo.' };
  }

  const orderItems = repriced.items.map((item) => ({
    order_id: order.id,
    ...item,
  }));

  const { error: itemsError } = await supabaseAdmin.from('order_items').insert(orderItems);

  if (itemsError) {
    console.error('Error creating order items:', itemsError.message);
    await supabaseAdmin.from('orders').delete().eq('id', order.id);
    return { success: false, error: 'Error al crear el pedido. Intentá de nuevo.' };
  }

  return {
    success: true,
    orderId: order.id,
    itemsSubtotal,
    deliveryFee: delivery.fee,
    totalPrice,
    deliveryDistanceKm: delivery.distanceKm,
  };
}
