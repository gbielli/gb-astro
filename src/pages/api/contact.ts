export const prerender = false;

import type { APIRoute } from 'astro';
import { Resend } from 'resend';

// Formulaire de contact de la homepage (pop-up) : envoie le message par email via Resend.
// Expéditeur sur le domaine vérifié, « Répondre » renvoie directement vers le visiteur.
// Créé à la demande : sans clé, `new Resend()` plante dès le chargement de la fonction
const API_KEY = import.meta.env.RESEND_API_KEY;
const FROM = import.meta.env.CONTACT_FROM || 'Site guillaumebielli.fr <contact@guillaumebielli.fr>';
const TO = import.meta.env.CONTACT_TO || 'guillaume.bielli@gmail.com';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Un humain met plus de 2,5 s à remplir trois champs : en dessous, c'est un robot
const MIN_FILL_MS = 2500;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export const POST: APIRoute = async ({ request }) => {
  let data: Record<string, unknown>;
  try {
    data = await request.json();
  } catch {
    return json({ error: 'Requête invalide' }, 400);
  }

  const firstName = String(data.firstName ?? '').replace(/[\r\n]+/g, ' ').trim();
  const email = String(data.email ?? '').trim();
  const message = String(data.message ?? '').trim();
  const honeypot = String(data.website ?? '');
  const elapsed = Number(data.elapsed ?? 0);
  // Page d'où part le message (landing ou article), simple chemin
  const source = String(data.source ?? '').trim().slice(0, 200);
  const sourcePath = /^\/[\w\-\/.%]*$/.test(source) ? source : '';

  // Robots : on répond « OK » sans rien envoyer, pour ne pas leur apprendre à contourner
  if (honeypot || elapsed < MIN_FILL_MS) return json({ success: true });

  if (!firstName || firstName.length > 80) return json({ error: 'Indiquez votre prénom.', field: 'firstName' }, 400);
  if (!EMAIL_RE.test(email) || email.length > 254) return json({ error: 'Cet email ne semble pas valide.', field: 'email' }, 400);
  if (message.length < 2) return json({ error: 'Écrivez-moi un petit message.', field: 'message' }, 400);
  if (message.length > 5000) return json({ error: 'Votre message est trop long (5 000 caractères max).', field: 'message' }, 400);

  if (!API_KEY) {
    console.error('[contact] RESEND_API_KEY manquante');
    return json({ error: "L'envoi n'est pas disponible pour le moment." }, 500);
  }

  try {
    const { error } = await new Resend(API_KEY).emails.send({
      from: FROM,
      to: TO,
      replyTo: email,
      subject: `Nouveau message de ${firstName} via guillaumebielli.fr`,
      text: `${message}\n\n—\n${firstName} <${email}>\nEnvoyé depuis le formulaire de guillaumebielli.fr${sourcePath && sourcePath !== '/' ? ` (page ${sourcePath})` : ''}`,
    });
    if (error) {
      console.error('[contact] Resend error:', error);
      return json({ error: "L'envoi a échoué." }, 500);
    }
  } catch (err) {
    console.error('[contact] Exception:', err);
    return json({ error: "L'envoi a échoué." }, 500);
  }

  return json({ success: true });
};
