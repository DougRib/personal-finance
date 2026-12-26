import { Children, isValidElement, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { Badge, type BadgeTone } from './Badge';
import { Glass } from './Glass';
import { Tap } from './Tap';
import { radius, space, useTheme } from './theme';
import { Txt, type Tone } from './Txt';

/** Lista agrupada em vidro, com linhas separadas por um traço. Linhas entram e saem suavemente. */
export function Group({ title, children }: { title?: string; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      {title ? <Txt variant="heading">{title}</Txt> : null}
      <Glass style={styles.group}>
        {Children.toArray(children).map((child, index) => (
          <Animated.View
            key={isValidElement(child) ? child.key : index}
            entering={FadeIn.delay(Math.min(index, 8) * 40).duration(300)}
            exiting={FadeOut.duration(200)}
            layout={LinearTransition.duration(220)}
            style={index > 0 && { borderTopWidth: 1, borderTopColor: colors.line }}
          >
            {child}
          </Animated.View>
        ))}
      </Glass>
    </View>
  );
}

interface RowProps {
  title: string;
  subtitle?: string;
  subtitleTone?: Tone;
  /** Situação em destaque: atrasada, vence logo, paga. */
  badge?: { label: string; tone: BadgeTone };
  value?: string;
  valueTone?: Tone;
  left?: ReactNode;
  onPress?(): void;
}

export function Row({ title, subtitle, subtitleTone = 'muted', badge, value, valueTone = 'ink', left, onPress }: RowProps) {
  const content = (
    <>
      <View style={styles.grow}>
        <Txt variant="strong" numberOfLines={1}>{title}</Txt>
        {subtitle ? <Txt variant="caption" tone={subtitleTone}>{subtitle}</Txt> : null}
        {badge ? <Badge {...badge} /> : null}
      </View>
      {value ? <Txt variant="strong" tone={valueTone}>{value}</Txt> : null}
    </>
  );
  return (
    <View style={styles.row}>
      {left}
      {onPress ? (
        <Tap accessibilityRole="button" effect="glow" onPress={onPress} style={styles.body}>
          {content}
        </Tap>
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
  group: { overflow: 'hidden', paddingVertical: space.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, minHeight: 66 },
  body: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, paddingHorizontal: space.sm, borderRadius: radius.sm },
  grow: { flex: 1, minWidth: 0, gap: 2 },
  empty: { padding: space.lg },
});
