import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Button } from './Button';
import { radius, space, useTheme } from './theme';
import { Txt } from './Txt';

interface Props {
  title: string;
  onClose(): void;
  onSave?(): void;
  saveLabel?: string;
  busy?: boolean;
  error?: string | null;
  children: ReactNode;
}

/** Folha que sobe da borda, usada em todos os formulários. */
export function Sheet({ title, onClose, onSave, saveLabel = 'Salvar', busy, error, children }: Props) {
  const { colors } = useTheme();
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Fechar" />
        <View style={[styles.sheet, { backgroundColor: colors.raised }]}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <Txt variant="title">{title}</Txt>
            {children}
            {error ? <Txt tone="late" accessibilityRole="alert">{error}</Txt> : null}
            <View style={styles.actions}>
              <Button variant="plain" label={onSave ? 'Cancelar' : 'Fechar'} onPress={onClose} />
              {onSave ? <Button label={saveLabel} onPress={onSave} busy={busy} /> : null}
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: 'rgba(20,18,24,0.45)' },
  sheet: { width: '100%', maxWidth: 480, maxHeight: '90%', borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  content: { padding: space.xl, gap: space.lg },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.sm },
});
