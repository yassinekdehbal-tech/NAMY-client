import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  StyleSheet, KeyboardAvoidingView, Platform,
} from 'react-native';
import { COLORS, SIZES } from '../lib/theme';
import {
  sendMessage, loadMessages, markAsRead,
  subscribeToMessages, sendTypingIndicator, subscribeToTyping,
} from '../lib/chatModule';

export default function ChatScreen({ expeditionId, userId, userRole, onClose }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const flatListRef = useRef();
  const typingTimeout = useRef();

  useEffect(() => {
    let unsubMsg, unsubTyping;

    (async () => {
      const msgs = await loadMessages(expeditionId);
      setMessages(msgs);
      await markAsRead(expeditionId, userId);
    })();

    unsubMsg = subscribeToMessages(expeditionId, (newMsg) => {
      setMessages((prev) => [...prev, newMsg]);
      markAsRead(expeditionId, userId);
    });

    unsubTyping = subscribeToTyping(expeditionId, userId, () => {
      setIsTyping(true);
      clearTimeout(typingTimeout.current);
      typingTimeout.current = setTimeout(() => setIsTyping(false), 3000);
    });

    return () => {
      unsubMsg?.();
      unsubTyping?.();
    };
  }, [expeditionId, userId]);

  const handleSend = useCallback(async () => {
    const content = text.trim();
    if (!content) return;
    setText('');
    try {
      await sendMessage(expeditionId, userId, userRole, content);
    } catch (e) {
      console.warn('Send message error:', e);
    }
  }, [text, expeditionId, userId, userRole]);

  function handleTextChange(val) {
    setText(val);
    sendTypingIndicator(expeditionId, userId);
  }

  const renderMessage = ({ item }) => {
    const isMe = item.expediteur_id === userId;
    return (
      <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleThem]}>
        <Text style={[styles.bubbleText, isMe && styles.bubbleTextMe]}>
          {item.contenu}
        </Text>
        <Text style={[styles.bubbleTime, isMe && styles.bubbleTimeMe]}>
          {new Date(item.created_at).toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit',
          })}
          {isMe && (item.lu ? ' ✓✓' : ' ✓')}
        </Text>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose}>
          <Text style={styles.closeBtn}>← Retour</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Service client NAMY</Text>
        <View style={{ width: 60 }} />
      </View>

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id?.toString()}
        renderItem={renderMessage}
        contentContainerStyle={styles.messageList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
      />

      {isTyping && (
        <View style={styles.typingBar}>
          <Text style={styles.typingText}>En train d'écrire...</Text>
        </View>
      )}

      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={handleTextChange}
          placeholder="Votre message..."
          placeholderTextColor={COLORS.textMuted}
          multiline
          maxLength={1000}
        />
        <TouchableOpacity
          style={[styles.sendBtn, !text.trim() && styles.sendBtnDisabled]}
          onPress={handleSend}
          disabled={!text.trim()}
        >
          <Text style={styles.sendBtnText}>↑</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  closeBtn: { color: COLORS.accent, fontSize: SIZES.md, fontWeight: '500' },
  headerTitle: { fontSize: SIZES.md, fontWeight: '600', color: COLORS.text },
  messageList: { padding: 16, paddingBottom: 8 },
  bubble: {
    maxWidth: '78%',
    padding: 12,
    borderRadius: 16,
    marginBottom: 8,
  },
  bubbleMe: {
    backgroundColor: COLORS.accent,
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  bubbleThem: {
    backgroundColor: COLORS.surface,
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  bubbleText: { fontSize: SIZES.md, color: COLORS.text, lineHeight: 20 },
  bubbleTextMe: { color: '#fff' },
  bubbleTime: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 4,
    textAlign: 'right',
  },
  bubbleTimeMe: { color: 'rgba(255,255,255,0.7)' },
  typingBar: {
    paddingHorizontal: 20,
    paddingVertical: 4,
  },
  typingText: { fontSize: SIZES.xs, color: COLORS.textMuted, fontStyle: 'italic' },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 12,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: SIZES.md,
    color: COLORS.text,
    maxHeight: 100,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { opacity: 0.4 },
  sendBtnText: { color: '#fff', fontSize: 18, fontWeight: '700' },
});
