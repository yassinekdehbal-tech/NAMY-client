import { supabase } from './supabase';

/**
 * Module de tchat autonome — réutilisable sur les 3 rôles.
 * Table messages : id, expedition_id, expediteur_id, expediteur_role, contenu, lu, created_at
 */

let typingChannel = null;

/** Envoyer un message */
export async function sendMessage(expeditionId, expediteurId, expediteurRole, contenu) {
  const { data, error } = await supabase.from('messages').insert({
    expedition_id: expeditionId,
    expediteur_id: expediteurId,
    expediteur_role: expediteurRole,
    contenu,
    lu: false,
  }).select().single();

  if (error) throw error;
  return data;
}

/** Charger les messages d'une expédition */
export async function loadMessages(expeditionId) {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('expedition_id', expeditionId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return data || [];
}

/** Marquer les messages comme lus */
export async function markAsRead(expeditionId, currentUserId) {
  await supabase
    .from('messages')
    .update({ lu: true })
    .eq('expedition_id', expeditionId)
    .neq('expediteur_id', currentUserId)
    .eq('lu', false);
}

/** Compter les messages non lus */
export async function countUnread(expeditionId, currentUserId) {
  const { count } = await supabase
    .from('messages')
    .select('*', { count: 'exact', head: true })
    .eq('expedition_id', expeditionId)
    .neq('expediteur_id', currentUserId)
    .eq('lu', false);

  return count || 0;
}

/** S'abonner aux nouveaux messages (Supabase Realtime) */
export function subscribeToMessages(expeditionId, onNewMessage) {
  const channel = supabase
    .channel(`messages:${expeditionId}`)
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'messages',
      filter: `expedition_id=eq.${expeditionId}`,
    }, (payload) => {
      onNewMessage(payload.new);
    })
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

/** Envoyer l'indicateur "en train d'écrire" */
export function sendTypingIndicator(expeditionId, userId) {
  if (!typingChannel) {
    typingChannel = supabase.channel('typing');
    typingChannel.subscribe();
  }
  typingChannel.send({
    type: 'broadcast',
    event: 'typing',
    payload: { expedition_id: expeditionId, user_id: userId },
  });
}

/** S'abonner à l'indicateur "en train d'écrire" */
export function subscribeToTyping(expeditionId, currentUserId, onTyping) {
  const channel = supabase
    .channel(`typing:${expeditionId}`)
    .on('broadcast', { event: 'typing' }, (payload) => {
      if (payload.payload?.user_id !== currentUserId &&
          payload.payload?.expedition_id === expeditionId) {
        onTyping(payload.payload.user_id);
      }
    })
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
