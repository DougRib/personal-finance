import type { Category } from '@mywallet/contracts';
import type { Option } from '../../ui/Choice';
import type { IconName } from '../../ui/Icon';

const ICONS: Record<string, IconName> = {
  Moradia: 'home-outline',
  Mercado: 'cart-outline',
  Alimentação: 'restaurant-outline',
  Transporte: 'car-outline',
  Saúde: 'medkit-outline',
  Lazer: 'game-controller-outline',
  Serviços: 'construct-outline',
  Cartão: 'card-outline',
  Educação: 'school-outline',
  Salário: 'cash-outline',
};

/** As categorias de um tipo como opções de escolha, cada uma com seu desenho. */
export function categoryOptions(categories: Category[], kind: 'expense' | 'income'): Option<string | null>[] {
  return [
    { value: null, label: 'Sem categoria', icon: 'remove-circle-outline' },
    ...categories.filter((c) => c.kind === kind).map((c) => ({ value: c.id, label: c.name, icon: ICONS[c.name] ?? 'pricetag-outline' })),
  ];
}
