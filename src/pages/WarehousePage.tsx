import { useSearchParams } from 'react-router';
import { SegmentedControl, Stack } from '@mantine/core';
import { PageHeader } from '../components/common';
import { BalancesTab } from './warehouse/BalancesTab';
import { DocumentsTab } from './warehouse/DocumentsTab';
import { ItemsTab } from './warehouse/ItemsTab';
import { WarehouseOverview } from './warehouse/WarehouseOverview';

type Tab = 'overview' | 'balances' | 'documents' | 'items';
const TABS: { value: Tab; label: string }[] = [
  { value: 'overview', label: 'Огляд' },
  { value: 'balances', label: 'Залишки' },
  { value: 'documents', label: 'Документи' },
  { value: 'items', label: 'Номенклатура' },
];

export default function WarehousePage() {
  const [params, setParams] = useSearchParams();
  const tab = (TABS.find((item) => item.value === params.get('tab'))?.value ?? 'overview') as Tab;
  const show = (next: Tab) => setParams(next === 'overview' ? {} : { tab: next }, { replace: true });

  return (
    <Stack gap="lg">
      <PageHeader title="Склад" description="Залишки виробів і комплектуючих, прихід, відвантаження, посилки клієнтів" />
      <SegmentedControl value={tab} onChange={(value) => show(value as Tab)} data={TABS} style={{ alignSelf: 'flex-start' }} />
      {tab === 'overview' && <WarehouseOverview onOpenBalances={() => show('balances')} />}
      {tab === 'balances' && <BalancesTab />}
      {tab === 'documents' && <DocumentsTab />}
      {tab === 'items' && <ItemsTab />}
    </Stack>
  );
}
