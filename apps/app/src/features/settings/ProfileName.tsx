import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { api } from '../../lib/api';
import { useAction } from '../../lib/queries';
import { useSession } from '../../lib/session';
import { Button } from '../../ui/Button';
import { Field } from '../../ui/Field';
import { space } from '../../ui/theme';
import { Txt } from '../../ui/Txt';

/** Como o app chama a pessoa na saudação e no menu. */
export function ProfileName() {
  const session = useSession();
  const [name, setName] = useState(session.user?.name ?? '');
  const save = useAction(async () => {
    await api('/auth/me', { method: 'PATCH', body: { name } });
    await session.refresh();
  });
  const changed = name.trim() !== '' && name.trim() !== session.user?.name;

  return (
    <View style={styles.wrap}>
      <Field label="Como te chamamos" value={name} onChangeText={setName} maxLength={60} placeholder="Seu nome" />
      {save.error ? <Txt tone="late">{save.error.message}</Txt> : null}
      {changed ? (
        <View style={styles.actions}>
          <Button label="Salvar nome" busy={save.isPending} onPress={() => save.mutate()} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  actions: { flexDirection: 'row' },
});
