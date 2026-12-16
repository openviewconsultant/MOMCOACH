import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { sendLeadMagnetEmail } from '@/lib/email';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LINK_TTL_SECONDS = 60 * 60 * 48;
const RESEND_COOLDOWN_MS = 10 * 60 * 1000;

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const nombre = String(body?.nombre ?? '').trim();
  const email = String(body?.email ?? '').trim().toLowerCase();
  const urlOrigen = String(body?.urlOrigen ?? '').slice(0, 500);

  // Campo trampa: las personas no lo ven; los bots lo rellenan.
  if (body?.website) return NextResponse.json({ sent: false });

  if (!nombre || nombre.length > 120 || email.length > 254 || !EMAIL_REGEX.test(email)) {
    return NextResponse.json({ error: 'Revisa tu nombre y correo.' }, { status: 400 });
  }
  if (body?.autorizacion !== true) {
    return NextResponse.json({ error: 'Necesitamos tu autorización para tratar tus datos.' }, { status: 400 });
  }

  try {
    const supabase = createAdminClient();

    // Evita que el formulario se use para llenar de correos a un tercero.
    const { data: recent } = await supabase
      .from('leads')
      .select('id')
      .eq('email', email)
      .gte('guia_enviada_at', new Date(Date.now() - RESEND_COOLDOWN_MS).toISOString())
      .limit(1);

    const { data: lead, error } = await supabase
      .from('leads')
      .insert({ nombre, email, url_origen: urlOrigen, autorizacion: true })
      .select('id')
      .single();
    if (error) throw error;

    if (recent?.length) return NextResponse.json({ sent: true });

    const filePath = process.env.LEAD_MAGNET_PATH;
    if (!filePath) {
      console.warn('[leads] Falta LEAD_MAGNET_PATH: el registro se guardó sin enviar la guía.');
      return NextResponse.json({ sent: false });
    }

    try {
      const { data: signed, error: signError } = await supabase.storage
        .from('productos')
        .createSignedUrl(filePath, LINK_TTL_SECONDS);
      if (signError || !signed) throw signError ?? new Error('Sin enlace firmado');
      await sendLeadMagnetEmail({ to: email, name: nombre, downloadUrl: signed.signedUrl });
      await supabase.from('leads').update({ guia_enviada_at: new Date().toISOString() }).eq('id', lead.id);
      return NextResponse.json({ sent: true });
    } catch (sendError) {
      console.error('[leads] No se pudo enviar la guía', sendError);
      return NextResponse.json({ sent: false });
    }
  } catch (err) {
    console.error('[leads] Error guardando el registro', err);
    return NextResponse.json({ error: 'No pudimos registrar tus datos. Inténtalo de nuevo.' }, { status: 500 });
  }
}
