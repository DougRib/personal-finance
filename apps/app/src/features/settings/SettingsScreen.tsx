import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { api } from '../../lib/api';
import { useAction } from '../../lib/queries';
import { useSession } from '../../lib/session';
import { Button } from '../../ui/Button';
import { Choice } from '../../ui/Choice';
import { Field } from '../../ui/Field';
import { Glass } from '../../ui/Glass';
import { Presence } from '../../ui/motion';
import { Screen } from '../../ui/Screen';
import { Sheet } from '../../ui/Sheet';
import { accents, space, useTheme, type AccentName } from '../../ui/theme';
import { Txt } from '../../ui/Txt';
import { exportData } from './exportData';
import { ProfileName } from './ProfileName';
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
      <Glass style={styles.card}>
        <Txt variant="heading">Perfil</Txt>
        <Txt tone="muted">{session.user?.email}</Txt>
        <ProfileName />
      </Glass>
      <Glass style={styles.card}>
        <Txt variant="heading">Visual</Txt>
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
      </Glass>
      <Glass style={styles.card}>
        <TwoFactor />
      </Glass>
      <Glass style={styles.card}>
        <Txt variant="heading">Seus dados</Txt>
        {download.error ? <Txt tone="late">{download.error.message}</Txt> : null}
        <View style={styles.actions}>
          <Button variant="secondary" label="Exportar" busy={download.isPending} onPress={() => download.mutate()} />
          <Button variant="danger" label="Excluir tudo" onPress={() => setDeleting(true)} />
        </View>
      </Glass>
      <View style={styles.actions}>
        <Button variant="secondary" icon="log-out-outline" label="Sair" onPress={() => void session.signOut()} />
      </View>
      <Presence>{deleting ? <DeleteSheet onClose={() => setDeleting(false)} /> : null}</Presence>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: space.lg, gap: space.md },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
