import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { api } from '../../lib/api';
import { useAction } from '../../lib/queries';
import { useSession } from '../../lib/session';
import { Button } from '../../ui/Button';
import { Choice } from '../../ui/Choice';
import { Field } from '../../ui/Field';
import { Screen } from '../../ui/Screen';
import { Sheet } from '../../ui/Sheet';
import { accents, space, useTheme, type AccentName } from '../../ui/theme';
import { Txt } from '../../ui/Txt';
import { exportData } from './exportData';
import { TwoFactor } from './TwoFactor';

function DeleteSheet({ onClose }: { onClose(): void }) {
  const session = useSession();
  const [password, setPassword] = useState('');
  const remove = useAction(() => api('/me', { method: 'DELETE', body: { password } }));
  return (
    <Sheet
      title="Excluir tudo"
      onClose={onClose}
      saveLabel="Excluir definitivamente"
      busy={remove.isPending}
      error={remove.error?.message}
      onSave={() => remove.mutate(undefined, { onSuccess: () => void session.forget() })}
    >
      <Txt tone="late">Apaga seu acesso, bancos, contas e lançamentos. Não dá para desfazer: exporte antes se quiser guardar.</Txt>
      <Field label="Sua senha" value={password} onChangeText={setPassword} secureTextEntry />
    </Sheet>
  );
}

export function SettingsScreen() {
  const theme = useTheme();
  const session = useSession();
  const [deleting, setDeleting] = useState(false);
  const download = useAction(exportData);

  return (
    <Screen title="Ajustes">
      <Txt tone="muted">{session.user?.email}</Txt>
      <Choice
        label="Cor"
        options={Object.entries(accents).map(([value, accent]) => ({ value: value as AccentName, label: accent.label }))}
        value={theme.accentName}
        onChange={theme.setAccent}
      />
      <Choice
        label="Aparência"
        options={[{ value: 'system', label: 'Do aparelho' }, { value: 'light', label: 'Clara' }, { value: 'dark', label: 'Escura' }]}
        value={theme.mode}
        onChange={theme.setMode}
      />
      <TwoFactor />
      <View style={styles.block}>
        <Txt variant="heading">Seus dados</Txt>
        {download.error ? <Txt tone="late">{download.error.message}</Txt> : null}
        <View style={styles.actions}>
          <Button variant="secondary" label="Exportar" busy={download.isPending} onPress={() => download.mutate()} />
          <Button variant="danger" label="Excluir tudo" onPress={() => setDeleting(true)} />
        </View>
      </View>
      <View style={styles.actions}>
        <Button variant="plain" label="Sair" onPress={() => void session.signOut()} />
      </View>
      {deleting ? <DeleteSheet onClose={() => setDeleting(false)} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
