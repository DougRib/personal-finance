import type { TotpSetup } from '@mywallet/contracts';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { api } from '../../lib/api';
import { useAction } from '../../lib/queries';
import { useSession } from '../../lib/session';
import { Button } from '../../ui/Button';
import { Field } from '../../ui/Field';
import { Presence } from '../../ui/motion';
import { Sheet } from '../../ui/Sheet';
import { space } from '../../ui/theme';
import { Txt } from '../../ui/Txt';

/** Ativa a verificação em duas etapas e mostra os códigos de recuperação uma única vez. */
function EnableSheet({ setup, onClose }: { setup: TotpSetup; onClose(): void }) {
  const session = useSession();
  const [code, setCode] = useState('');
  const enable = useAction(
    (value: string) => api<{ recoveryCodes: string[] }>('/auth/2fa/enable', { method: 'POST', body: { code: value } }),
    'Verificação em duas etapas ativada',
  );
  const close = () => {
    void session.refresh();
    onClose();
  };

  if (enable.data) {
    return (
      <Sheet title="Guarde estes códigos" icon="key" onClose={close}>
        <Txt tone="muted">Cada um funciona uma vez, se você perder o celular. Eles não serão mostrados de novo.</Txt>
        <Txt variant="heading" selectable>{enable.data.recoveryCodes.join('\n')}</Txt>
      </Sheet>
    );
  }
  return (
    <Sheet title="Verificação em duas etapas" icon="shield-checkmark" onClose={onClose} onSave={() => enable.mutate(code.trim())} saveLabel="Ativar" busy={enable.isPending}>
      <Txt tone="muted">Leia o QR code num app autenticador, ou digite a chave, e informe o código de 6 números.</Txt>
      <View style={styles.center}>
        <Image source={{ uri: setup.qrCode }} style={styles.qr} accessibilityLabel="QR code do autenticador" />
      </View>
      <Txt selectable style={styles.secret} testID="totp-secret">{setup.secret}</Txt>
      <Field label="Código" value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={6} />
    </Sheet>
  );
}

function DisableSheet({ onClose }: { onClose(): void }) {
  const session = useSession();
  const [password, setPassword] = useState('');
  const disable = useAction(
    () => api('/auth/2fa/disable', { method: 'POST', body: { password } }),
    'Verificação em duas etapas desativada',
  );
  return (
    <Sheet
      title="Desativar duas etapas"
      icon="shield"
      onClose={onClose}
      saveLabel="Desativar"
      busy={disable.isPending}
      onSave={() => disable.mutate(undefined, { onSuccess: () => void session.refresh().then(onClose) })}
    >
      <Field label="Sua senha" value={password} onChangeText={setPassword} secureTextEntry />
    </Sheet>
  );
}

export function TwoFactor() {
  const enabled = useSession().user?.totpEnabled;
  const [setup, setSetup] = useState<TotpSetup | null>(null);
  const [disabling, setDisabling] = useState(false);
  const start = useAction(() => api<TotpSetup>('/auth/2fa/setup', { method: 'POST' }));

  return (
    <View style={styles.block}>
      <Txt variant="heading">Verificação em duas etapas</Txt>
      <Txt tone="muted">{enabled ? 'Ativa: o login pede um código do seu autenticador.' : 'Além da senha, pedir um código do celular.'}</Txt>
      <View style={styles.start}>
        {enabled ? (
          <Button variant="secondary" label="Desativar" onPress={() => setDisabling(true)} />
        ) : (
          <Button variant="secondary" label="Ativar" busy={start.isPending} onPress={() => start.mutate(undefined, { onSuccess: setSetup })} />
        )}
      </View>
      <Presence>{setup ? <EnableSheet setup={setup} onClose={() => setSetup(null)} /> : null}</Presence>
      <Presence>{disabling ? <DisableSheet onClose={() => setDisabling(false)} /> : null}</Presence>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.sm },
  start: { alignItems: 'flex-start' },
  center: { alignItems: 'center' },
  qr: { width: 220, height: 220, borderRadius: 8 },
  secret: { textAlign: 'center', letterSpacing: 1 },
});
