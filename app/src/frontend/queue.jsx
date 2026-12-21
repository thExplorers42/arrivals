import React, { useEffect, useMemo, useState } from 'react';
import ForgeReconciler, {
  Box, Button, ButtonGroup, DynamicTable, EmptyState, Heading, Inline, Link, Lozenge, SectionMessage, Spinner, Stack, Text, Tooltip, xcss,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const FILTERS = [
  { key: 'needsYou', label: 'Needs you' },
  { key: 'atRisk', label: 'At risk' },
  { key: 'open', label: 'All open' },
  { key: 'all', label: 'Everything' },
];

const head = {
  cells: [
    { key: 'po', content: 'PO', isSortable: true },
    { key: 'supplier', content: 'Supplier', isSortable: true },
    { key: 'material', content: 'Material' },
    { key: 'qty', content: 'Qty' },
    { key: 'need', content: 'Needed', isSortable: true },
    { key: 'promised', content: 'Promised' },
    { key: 'expected', content: 'Expected' },
    { key: 'status', content: 'Status' },
    { key: 'with', content: 'With' },
  ],
};

function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('needsYou');

  const load = async () => {
    setError(null);
    try {
      const d = await invoke('queue.load');
      setData(d);
      if (d?.counts && !d.counts.needsYou) setFilter(d.counts.atRisk ? 'atRisk' : 'open');
    } catch (e) {
      setError(String(e?.message || e));
    }
  };
  useEffect(() => { load(); }, []);

  const rows = useMemo(() => {
    if (!data?.rows) return [];
    const pick = {
      needsYou: (r) => r.needsYou,
      atRisk: (r) => r.riskKey === 'late' || r.riskKey === 'atRisk',
      open: (r) => r.riskKey !== 'done',
      all: () => true,
    }[filter];
    return data.rows.filter(pick).map((r) => ({
      key: `${r.key}-${r.line}`,
      cells: [
        { key: r.po, content: <Link href={`/browse/${r.key}`}>{r.lines > 1 ? `${r.po} / ${r.line}` : r.po}</Link> },
        { key: r.supplier, content: <Text>{r.supplier}</Text> },
        { key: 'm', content: <Text>{r.material}</Text> },
        { key: 'q', content: <Text>{r.qty}</Text> },
        { key: r.needIso, content: <Text>{r.need}</Text> },
        { key: 'p', content: <Text>{r.promised}</Text> },
        { key: 'e', content: <Text weight="semibold">{r.expected}</Text> },
        { key: 's', content: <Lozenge appearance={r.risk.type}>{r.risk.label}</Lozenge> },
        { key: 'w', content: r.needsYou ? <Tooltip content={r.reason || ''}><Lozenge appearance="new">Needs you</Lozenge></Tooltip> : <Text color="color.text.subtle">{r.handler}</Text> },
      ],
    }));
  }, [data, filter]);

  if (error) return <SectionMessage appearance="error" title="Couldn't load Arrivals"><Text>{error}</Text></SectionMessage>;
  if (!data) return <Spinner label="Loading open purchase orders" />;
  if (!data.setup) {
    return <EmptyState header="Arrivals isn't set up yet" description="An admin can set it up under Jira settings, Apps, Arrivals setup. It takes about a minute with the sample project." />;
  }
  const c = data.counts;
  const needs = data.rows.filter((r) => r.needsYou).reduce((m, r) => ({ ...m, [r.key]: r }), {});

  return (
    <Stack space="space.300">
      <Stack space="space.100">
        <Heading size="large">Arrivals</Heading>
        <Text>
          {c.needsYou ? `${c.needsYou} ${c.needsYou === 1 ? 'PO needs' : 'POs need'} you. ` : 'Nothing needs you. '}
          Arrivals is handling {c.handledByArrivals} {c.handledByArrivals === 1 ? 'PO' : 'POs'} with suppliers.
          {c.atRisk ? ` ${c.atRisk} open ${c.atRisk === 1 ? 'line is' : 'lines are'} late or at risk.` : ''}
        </Text>
      </Stack>

      {filter === 'needsYou' && Object.values(needs).length ? (
        <Stack space="space.100">
          {Object.values(needs).map((r) => (
            <Box key={r.key} xcss={xcss({ backgroundColor: 'color.background.discovery', borderRadius: 'border.radius', padding: 'space.150' })}>
              <Inline spread="space-between" alignBlock="center">
                <Text><Link href={`/browse/${r.key}`}>PO {r.po}</Link> · {r.supplier}: {r.reason}</Text>
              </Inline>
            </Box>
          ))}
        </Stack>
      ) : null}

      <Inline space="space.100" alignBlock="center" spread="space-between">
        <ButtonGroup>
          {FILTERS.map((f) => (
            <Button key={f.key} appearance={filter === f.key ? 'primary' : 'subtle'} onClick={() => setFilter(f.key)}>
              {f.label}{f.key === 'needsYou' ? ` (${c.needsYou})` : f.key === 'atRisk' ? ` (${c.atRisk})` : f.key === 'open' ? ` (${c.open})` : ''}
            </Button>
          ))}
        </ButtonGroup>
        <Button appearance="subtle" onClick={load}>Refresh</Button>
      </Inline>

      <DynamicTable
        head={head}
        rows={rows}
        rowsPerPage={25}
        emptyView={<Text color="color.text.subtle">{filter === 'needsYou' ? 'Nothing needs you right now.' : 'No lines here.'}</Text>}
      />
      <Text size="small" color="color.text.subtle">Needed: at your dock. Promised: the supplier's own words, converted to a dock date with their transit days. Expected: the promise adjusted by how this supplier kept past promises, or their usual lead time if there is no promise yet.</Text>
    </Stack>
  );
}

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
