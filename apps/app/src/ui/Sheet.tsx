import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, FadeOutDown } from 'react-native-reanimated';
import { Button } from './Button';
import { Glass } from './Glass';
import { EXIT_MS, useClosing } from './motion';
import { space } from './theme';
import { Txt } from './Txt';
import { web } from './web';

interface Props {
  title: string;
  onClose(): void;
  onSave?(): void;
  saveLabel?: string;
  busy?: boolean;
  error?: string | null;
  children: ReactNode;
}

/** Folha de vidro que sobe da borda, usada em todos os formulários. Feche dentro de um <Presence>. */
export function Sheet({ title, onClose, onSave, saveLabel = 'Salvar', busy, error, children }: Props) {
  const closing = useClosing();
  return (
    <Modal transparent animationType="none" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.frame} pointerEvents={closing ? 'none' : 'auto'}>
        {closing ? null : (
          <>
            <Animated.View
              entering={FadeIn.duration(200)}
              exiting={FadeOut.duration(EXIT_MS)}
              style={[StyleSheet.absoluteFill, styles.backdrop, web({ backdropFilter: 'blur(6px)' })]}
            >
              <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Fechar" />
            </Animated.View>
            <Animated.View entering={FadeInDown.duration(320)} exiting={FadeOutDown.duration(EXIT_MS)} style={styles.holder}>
              <Glass strong style={styles.sheet}>
                <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                  <Txt variant="title">{title}</Txt>
                  {children}
                  {error ? <Txt tone="late" accessibilityRole="alert">{error}</Txt> : null}
                  <View style={styles.actions}>
                    <Button variant="plain" label={onSave ? 'Cancelar' : 'Fechar'} onPress={onClose} />
                    {onSave ? <Button label={saveLabel} onPress={onSave} busy={busy} /> : null}
                  </View>
                </ScrollView>
              </Glass>
            </Animated.View>
          </>
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  backdrop: { backgroundColor: 'rgba(22,16,44,0.40)' },
  holder: { width: '100%', maxWidth: 500, maxHeight: '90%' },
  sheet: { flexShrink: 1, overflow: 'hidden', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  content: { padding: space.xl, gap: space.lg },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.sm },
});
