import { supabase } from './supabase';

/**
 * Détecte le rôle de l'utilisateur après authentification.
 * - Vérifie table utilisateurs → role='vendeur' → VENDEUR
 * - Vérifie table expeditions → email_client correspond → CLIENT_FINAL
 * - Sinon → PUBLIC
 */
export async function detectRole(email) {
  try {
    // 1. Vérifier dans utilisateurs
    const { data: user } = await supabase
      .from('utilisateurs')
      .select('id, role, entreprise_id, prenom, nom')
      .eq('email', email)
      .maybeSingle();

    if (user && user.role === 'vendeur') {
      return {
        role: 'vendeur',
        userId: user.id,
        entrepriseId: user.entreprise_id,
        prenom: user.prenom,
        nom: user.nom,
      };
    }

    // 2. Vérifier dans expeditions
    const { data: expeditions } = await supabase
      .from('expeditions')
      .select('id')
      .eq('email_client', email)
      .limit(1);

    if (expeditions && expeditions.length > 0) {
      return {
        role: 'client_final',
        email,
        prenom: user?.prenom || null,
        nom: user?.nom || null,
        userId: user?.id || null,
      };
    }

    // 3. Sinon → grand public
    return {
      role: 'public',
      email,
      prenom: user?.prenom || null,
      nom: user?.nom || null,
      userId: user?.id || null,
    };
  } catch (err) {
    console.warn('[detectRole] Error:', err);
    return { role: 'public', email };
  }
}
