import { Children, isValidElement, type ReactNode } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { Button } from './Button';
import { Appear, Presence } from './motion';
import { space, useTheme } from './theme';
import { Txt } from './Txt';

export function Screen({ title, actions, children }: { title?: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {title || actions ? (
        <Appear style={styles.header}>
          {title ? <Txt variant="title" accessibilityRole="header">{title}</Txt> : <View />}
          <View style={styles.actions}>{actions}</View>
        </Appear>
      ) : null}
      {Children.toArray(children).map((child, index) =>
        // Folhas e estado de busca ficam sem moldura: quando não aparecem, não podem deixar um vão.
        isValidElement(child) && (child.type === Presence || child.type === Status) ? (
          child
        ) : (
          <Appear key={isValidElement(child) ? child.key : index} order={index + 1}>
            {child}
          </Appear>
        ),
      )}
    </ScrollView>
  );
}

/** Estado de carregamento ou erro de uma busca. */
export function Status({ loading, error, onRetry }: { loading: boolean; error: Error | null; onRetry(): void }) {
  const { colors } = useTheme();
  if (loading) return <ActivityIndicator color={colors.accent} />;
  if (!error) return null;
  return (
    <View style={styles.error}>
      <Txt tone="late">{error.message}</Txt>
      <Button variant="secondary" label="Tentar de novo" onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: space.lg, paddingBottom: space.xxl * 4, gap: space.xl, width: '100%', maxWidth: 1080, alignSelf: 'center' },
  header: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: space.md },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  error: { alignItems: 'flex-start', gap: space.sm },
});
