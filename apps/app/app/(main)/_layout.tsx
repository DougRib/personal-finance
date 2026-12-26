import { Slot } from 'expo-router';
import { NavShell } from '../../src/features/shell/NavShell';

export default function MainLayout() {
  return (
    <NavShell>
      <Slot />
    </NavShell>
  );
}
