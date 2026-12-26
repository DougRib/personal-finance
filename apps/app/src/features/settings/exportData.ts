import { todayISO } from '@mywallet/domain';
import { Platform, Share } from 'react-native';
import { api } from '../../lib/api';

/** Na web baixa um arquivo; no celular abre o compartilhamento do sistema. */
export async function exportData() {
  const json = JSON.stringify(await api<object>('/export'), null, 2);
  const filename = `mywallet-${todayISO()}.json`;
  if (Platform.OS !== 'web') {
    await Share.share({ title: filename, message: json });
    return;
  }
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
