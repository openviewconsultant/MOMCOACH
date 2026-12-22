import type { createAdminClient } from '@/lib/supabase/admin';

/** Acepta el número solo si tiene entre 7 y 15 dígitos (máximo internacional). */
export function parsePhone(value: unknown): string | null {
  const phone = typeof value === 'string' ? value.trim().slice(0, 30) : '';
  const digits = phone.replace(/\D/g, '').length;
  return digits >= 7 && digits <= 15 ? phone : null;
}

export const PHONE_ERROR = 'Ingresa tu número de WhatsApp para poder contactarte.';

/**
 * Se guarda aparte de la creación de la orden: un fallo aquí (por ejemplo, la
 * columna sin crear) nunca debe impedir el pago.
 */
export async function saveOrderPhone(supabase: ReturnType<typeof createAdminClient>, orderId: string, phone: string) {
  const { error } = await supabase.from('orders').update({ buyer_phone: phone }).eq('id', orderId);
  if (error) console.error('No se pudo guardar el WhatsApp de la orden', { orderId, error });
}
