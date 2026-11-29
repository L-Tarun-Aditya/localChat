import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Colors, Radii, Spacing, Shadows, Typography } from '../config/theme';
import { SText } from './SText';
import type { Message } from '../types';

interface MessageBubbleProps {
  message: Message;
  streaming?: boolean;
}

export function MessageBubble({ message, streaming = false }: MessageBubbleProps) {
  const isUser = message.role === 'user';

  if (isUser) {
    return (
      <View style={styles.userWrapper}>
        <View style={styles.userBubble}>
          <SText variant="bodyMd" style={{ color: Colors.onSurface, textAlign: 'right' }}>
            {message.content}
          </SText>
        </View>
        <SText variant="labelSm" color={Colors.outline} style={{ textAlign: 'right', paddingRight: 4, marginTop: 2 }}>
          {formatTime(message.createdAt)}
        </SText>
      </View>
    );
  }

  return (
    <View style={styles.assistantWrapper}>
      <View style={styles.assistantBubble}>
        <SText variant="bodyMd" style={{ color: Colors.onSurface }}>
          {message.content}
          {streaming && <SText variant="bodyMd" color={Colors.primary}> ▋</SText>}
        </SText>
      </View>
      {message.metadata?.transport && (
        <SText variant="labelSm" color={Colors.secondary} style={{ marginTop: 4, paddingLeft: 4 }}>
          {message.metadata.transport === 'usb-proxy' ? 'via USB laptop proxy' : 'via Gemini'}
        </SText>
      )}
    </View>
  );
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  userWrapper: {
    alignSelf: 'flex-end',
    maxWidth: '85%',
    marginBottom: Spacing.sm,
  },
  userBubble: {
    backgroundColor: Colors.secondaryFixed + '80', // 50% opacity
    borderRadius: Radii.default,
    borderTopRightRadius: 4,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    ...Shadows.card,
  },
  assistantWrapper: {
    alignSelf: 'flex-start',
    maxWidth: '92%',
    marginBottom: Spacing.sm,
  },
  assistantBubble: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radii.default,
    borderTopLeftRadius: 4,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    ...Shadows.card,
  },
});
