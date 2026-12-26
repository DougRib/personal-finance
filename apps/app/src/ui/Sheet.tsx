import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, FadeOutDown } from 'react-native-reanimated';
import { Button } from './Button';
import { Glass } from './Glass';
import { Icon, type IconName } from './Icon';
import { EXIT_MS, useClosing } from './motion';
import { Tap } from './Tap';
import { radius, space, useTheme, WIDE } from './theme';
import { ToastViewport } from './Toaster';
import { Txt } from './Txt';
import { web } from './web';

interface Props {
  title: string;
  icon: IconName;
  onClose(): void;
  onSave?(): void;
  saveLabel?: string;
  busy?: boolean;
  /** Problema no preenchimento. Erros do servidor aparecem como aviso de canto. */
  error?: string | null;
  children: ReactNode;
}

/**
 * Janela de vidro usada em todos os formulários: centralizada em tela larga, subindo da borda no
 * celular. Cabeçalho e botões ficam fixos; só o meio rola. Feche dentro de um <Presence>.
 */
export function Sheet({ title, icon, onClose, onSave, saveLabel = 'Salvar', busy, error, children }: Props) {
  const { colors } = useTheme();
  const closing = useClosing();
  const wide = useWindowDimensions().width >= WIDE;
  return (
    <Modal transparent animationType="none" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.frame, wide && styles.middle]}
        pointerEvents={closing ? 'none' : 'auto'}
      >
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
              <Glass strong style={[styles.sheet, !wide && styles.attached]}>
                <View style={[styles.header, { borderBottomColor: colors.line }]}>
                  <View style={[styles.mark, { backgroundColor: colors.wash }]}>
                    <Icon name={icon} size={22} tone="accent" />
                  </View>
                  <Txt variant="heading" accessibilityRole="header" style={styles.title}>{title}</Txt>
                  <Tap accessibilityRole="button" accessibilityLabel="Fechar" onPress={onClose} style={[styles.close, { backgroundColor: colors.field }]}>
                    <Icon name="close" size={18} tone="muted" />
                  </Tap>
                </View>
                <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                  {children}
                </ScrollView>
                {error ? (
                  <View style={[styles.problem, { backgroundColor: colors.dangerBg }]}>
                    <Icon name="alert-circle" size={18} tone="dangerInk" />
                    <Txt variant="strong" tone="dangerInk" accessibilityRole="alert" style={styles.title}>{error}</Txt>
                  </View>
                ) : null}
                {onSave ? (
                  <View style={[styles.footer, { borderTopColor: colors.line }]}>
                    <View style={styles.cancel}>
                      <Button variant="secondary" label="Cancelar" onPress={onClose} />
                    </View>
                    <View style={styles.save}>
                      <Button label={saveLabel} onPress={onSave} busy={busy} />
                    </View>
                  </View>
                ) : null}
              </Glass>
            </Animated.View>
            <ToastViewport />
          </>
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  middle: { justifyContent: 'center', padding: space.xl },
  backdrop: { backgroundColor: 'rgba(22,16,44,0.40)' },
  holder: { width: '100%', maxWidth: 480, maxHeight: '92%' },
  sheet: { flexShrink: 1, overflow: 'hidden' },
  attached: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md, borderBottomWidth: 1 },
  mark: { width: 42, height: 42, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1 },
  close: { width: 36, height: 36, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { padding: space.lg, gap: space.md },
  problem: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginHorizontal: space.lg, marginBottom: space.sm, padding: space.md, borderRadius: radius.sm },
  footer: { flexDirection: 'row', gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.md, borderTopWidth: 1 },
  cancel: { flex: 1 },
  save: { flex: 2 },
});
