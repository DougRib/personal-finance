import { Children, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { radius, space, useTheme } from './theme';
import { Txt, type Tone } from './Txt';

/** Lista agrupada, com linhas separadas por um traço. */
export function Group({ title, children }: { title?: string; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      {title ? <Txt variant="heading">{title}</Txt> : null}
      <View style={[styles.group, { backgroundColor: colors.surface }]}>
        {Children.toArray(children).map((child, index) => (
          <View key={index} style={index > 0 && { borderTopWidth: 1, borderTopColor: colors.line }}>
            {child}
          </View>
        ))}
      </View>
    </View>
  );
}

interface RowProps {
  title: string;
  subtitle?: string;
  subtitleTone?: Tone;
  value?: string;
  valueTone?: Tone;
  left?: ReactNode;
  onPress?(): void;
}

export function Row({ title, subtitle, subtitleTone = 'muted', value, valueTone = 'ink', left, onPress }: RowProps) {
  const content = (
    <>
      <View style={styles.grow}>
        <Txt variant="strong" numberOfLines={1}>{title}</Txt>
        {subtitle ? <Txt variant="caption" tone={subtitleTone}>{subtitle}</Txt> : null}
      </View>
      {value ? <Txt variant="strong" tone={valueTone}>{value}</Txt> : null}
    </>
  );
  return (
    <View style={styles.row}>
      {left}
      {onPress ? (
        <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.body, { opacity: pressed ? 0.6 : 1 }]}>
          {content}
        </Pressable>
      ) : (
        <View style={styles.body}>{content}</View>
      )}
    </View>
  );
}

export function EmptyRow({ text }: { text: string }) {
  return (
    <View style={styles.empty}>
      <Txt tone="muted">{text}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md },
  group: { borderRadius: radius.md, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, minHeight: 64 },
  body: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
  grow: { flex: 1, minWidth: 0 },
  empty: { padding: space.lg },
});
