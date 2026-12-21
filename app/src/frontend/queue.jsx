import React, { useEffect, useMemo, useState } from 'react';
import ForgeReconciler, {
  Button, Checkbox, DynamicTable, EmptyState, FilePicker, Inline, Link, List, ListItem, Lozenge, Modal, ModalBody,
  ModalFooter, ModalHeader, ModalTitle, ModalTransition, ProgressBar, SectionMessage, Select, Spinner, Stack, Tab, TabList,
  TabPanel, Tabs, Text, TextArea,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// ---------- the open-order list ----------
const LINE_HEAD = {
  cells: [
    { key: 'po', content: 'PO', isSortable: true },
    { key: 'supplier', content: 'Supplier', isSortable: true },
    { key: 'material', content: 'Material' },
    { key: 'need', content: 'Needed', isSortable: true },
    { key: 'promised', content: 'Promised' },
    { key: 'expected', content: 'Expected', isSortable: true },
    { key: 'status', content: 'Status' },
    { key: 'with', content: 'With' },
  ],
};
const NEEDS_HEAD = {
  cells: [
    { key: 'po', content: 'PO' },
    { key: 'why', content: 'What needs you' },
    { key: 'need', content: 'Needed' },
    { key: 'expected', content: 'Expected' },
    { key: 'status', content: 'Status' },
  ],
};

function poCell(r, withLine) {
  return (
    <Stack space="space.0">
      <Link href={`/browse/${r.key}`}>{r.po}</Link>
      {withLine && r.lines > 1 ? <Text size="small" color="color.text.subtle">Line {r.line}</Text> : null}
    </Stack>
  );
}

function lineRows(rows) {
  return rows.map((r) => ({
    key: `${r.key}-${r.line}`,
    cells: [
      { key: `${r.po}-${String(r.line).padStart(4, '0')}`, content: poCell(r, true) },
      { key: r.supplier, content: <Text>{r.supplier}</Text> },
      { key: 'm', content: <Stack space="space.0"><Text>{r.material}</Text><Text size="small" color="color.text.subtle">{r.qty}</Text></Stack> },
      { key: r.needIso, content: <Text>{r.need}</Text> },
      { key: 'p', content: <Text>{r.promised}</Text> },
      { key: r.expectedIso || '9999', content: <Text weight="semibold">{r.expected}</Text> },
      { key: 's', content: <Lozenge appearance={r.risk.type}>{r.risk.label}</Lozenge> },
      { key: 'w', content: r.needsYou ? <Lozenge appearance="new">Needs you</Lozenge> : <Text color="color.text.subtle">{r.handler}</Text> },
    ],
  }));
}

/** One row per PO that needs the buyer, with the reason (the worst line's dates). */
function needsRows(rows) {
  const byKey = new Map();
  for (const r of rows.filter((x) => x.needsYou)) {
    const cur = byKey.get(r.key);
    if (!cur || r.rank < cur.rank) byKey.set(r.key, r);
  }
  return [...byKey.values()].map((r) => ({
    key: r.key,
    cells: [
      { key: 'po', content: <Stack space="space.0"><Link href={`/browse/${r.key}`}>{r.po}</Link><Text size="small" color="color.text.subtle">{r.supplier}</Text></Stack> },
      { key: 'why', content: <Text>{r.reason}</Text> },
      { key: 'n', content: <Text>{r.need}</Text> },
      { key: 'e', content: <Text weight="semibold">{r.expected}</Text> },
      { key: 's', content: <Lozenge appearance={r.risk.type}>{r.risk.label}</Lozenge> },
    ],
  }));
}

// ---------- update from the open-PO report ----------
function ImportModal({ onClose, canSample }) {
  const [step, setStep] = useState('input');
  const [text, setText] = useState('');
  const [sample, setSample] = useState(false);
  const [preview, setPreview] = useState(null);
  const [dateOrder, setDateOrder] = useState(null);
  const [receiveMissing, setReceiveMissing] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0, results: [] });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const doPreview = async (order) => {
    setBusy(true); setError(null);
    try {
      const p = await invoke('import.preview', { text, dateOrder: order || dateOrder || undefined, sample });
      setPreview(p);
      if (p.ok) setStep('preview');
    } catch (e) {
      setError(String(e?.message || e));
    } finally {
      setBusy(false);
    }
  };
  const useSample = async () => {
    setBusy(true); setError(null);
    try {
      const r = await invoke('import.sample');
      setText(r.text); setSample(true);
    } catch (e) {
      setError(String(e?.message || e));
    } finally {
      setBusy(false);
    }
  };
  const onFile = async (files) => {
    const f = files?.[0];
    if (!f) return;
    setBusy(true); setError(null);
    try {
      const r = await invoke('import.decodeFile', { data: f.data, name: f.name });
      setText(r.text); setSample(false);
    } catch (e) {
      setError(String(e?.message || e));
    } finally {
      setBusy(false);
    }
  };
  const apply = async () => {
    setStep('applying'); setError(null);
    let from = 0;
    const results = [];
    try {
      for (;;) {
        const r = await invoke('import.apply', { id: preview.id, from, receiveMissing });
        results.push(...(r.results || []));
        setProgress({ done: r.next ?? r.total, total: r.total, results: [...results] });
        if (r.done || r.next == null) break;
        from = r.next;
      }
      setStep('done');
    } catch (e) {
      setError(String(e?.message || e));
      setStep('done');
    }
  };

  const p = preview?.ok ? preview : null;
  const failed = progress.results.filter((r) => !r.ok);
  const nothing = p && !p.newPOs.length && !p.changes.length && !(receiveMissing && p.missing.length);
  return (
    <Modal onClose={() => onClose(step === 'done')} width="large">
      <ModalHeader><ModalTitle>Update from open-PO report</ModalTitle></ModalHeader>
      <ModalBody>
        <Stack space="space.200">
          {error ? <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage> : null}

          {step === 'input' ? (
            <Stack space="space.150">
              <Text>Paste the open-PO report from your ERP (rows copied from Excel work), or upload it as a CSV. Arrivals adds new POs, updates changed lines and records deliveries. Nothing changes until you confirm.</Text>
              {preview && !preview.ok ? (
                <SectionMessage appearance="warning" title="Some columns are missing">
                  <Text>Arrivals needs these columns: {preview.missing.join(', ')}. It found: {preview.found.join(', ') || 'none'}.</Text>
                </SectionMessage>
              ) : null}
              <FilePicker label="Upload a CSV" description="CSV or tab-separated text, with a header row" onChange={onFile} />
              <TextArea value={text} onChange={(e) => { setText(e.target.value); setSample(false); }} placeholder={'Purchasing Document\tItem\tName of Vendor\tShort Text\tOrder Quantity\tOrder Unit\tDelivery date'} />
              <Text size="small" color="color.text.subtle">Columns Arrivals understands: PO, item, supplier, description, quantity and delivery date (needed), plus unit, open quantity, order date, confirmed date and supplier email. SAP's ME2N labels work as they are. A supplier Arrivals doesn't know yet needs a supplier email.</Text>
              {canSample ? <Inline><Button appearance="subtle" isDisabled={busy} onClick={useSample}>Use a sample report</Button></Inline> : null}
            </Stack>
          ) : null}

          {step === 'preview' && p ? (
            <Stack space="space.200">
              <Text>
                {plural(p.poCount, 'PO')} in the report: {p.newPOs.length ? plural(p.newPOs.length, 'new PO') : 'no new POs'}
                {p.newSuppliers.length ? ` (${plural(p.newSuppliers.length, 'new supplier')})` : ''}, {p.changes.length ? plural(p.changes.length, 'change') : 'no changes'} to tracked POs.
                {' '}Dates read as {p.dateOrder === 'DMY' ? 'day/month/year' : 'month/day/year'}.
              </Text>
              {p.dateOrderGuessed ? (
                <Inline space="space.100" alignBlock="center">
                  <Text>Dates like 04/01 mean</Text>
                  <Select
                    inputId="order"
                    value={{ label: p.dateOrder === 'DMY' ? '4 January' : 'April 1', value: p.dateOrder }}
                    options={[{ label: 'April 1 (month/day)', value: 'MDY' }, { label: '4 January (day/month)', value: 'DMY' }]}
                    onChange={(o) => { setDateOrder(o.value); doPreview(o.value); }}
                  />
                </Inline>
              ) : null}
              {p.newPOs.length ? (
                <Stack space="space.050">
                  <Text weight="semibold">New POs</Text>
                  <List type="unordered">
                    {p.newPOs.map((x) => <ListItem key={x.number}><Text>PO {x.number} · {x.supplier}{x.newSupplier ? ' (new supplier)' : ''} · {plural(x.lines, 'line')} · first needed {x.firstNeed}{x.confirmed ? ' · has confirmed dates' : ''}</Text></ListItem>)}
                  </List>
                  <Text size="small" color="color.text.subtle">Arrivals asks their suppliers for dates in its next working-hours run, one email per PO.</Text>
                </Stack>
              ) : null}
              {p.changes.length ? (
                <Stack space="space.050">
                  <Text weight="semibold">Changes to tracked POs</Text>
                  <List type="unordered">
                    {p.changes.map((c, i) => <ListItem key={i}><Text>PO {c.number}: {c.text}</Text></ListItem>)}
                  </List>
                </Stack>
              ) : null}
              {p.missing.length ? (
                <Stack space="space.050">
                  <Text weight="semibold">Tracked POs not in this report</Text>
                  <Text>{p.missing.map((m) => `PO ${m.number}`).join(', ')}. A PO usually leaves the open-PO report when it has been delivered in full.</Text>
                  <Checkbox label={`Mark ${p.missing.length === 1 ? 'it' : `these ${p.missing.length}`} as received today`} isChecked={receiveMissing} onChange={(e) => setReceiveMissing(e.target.checked)} />
                </Stack>
              ) : null}
              {p.unknownSuppliers.length || p.problems.length ? (
                <SectionMessage appearance="warning" title="Left out">
                  <Stack space="space.050">
                    {p.unknownSuppliers.map((u) => <Text key={u.name}>{u.name} (PO {u.pos.join(', ')}): a new supplier, so add a supplier email column for it.</Text>)}
                    {p.problems.slice(0, 8).map((x, i) => <Text key={i}>{x.text}</Text>)}
                    {p.problems.length > 8 ? <Text>…and {p.problems.length - 8} more rows.</Text> : null}
                  </Stack>
                </SectionMessage>
              ) : null}
            </Stack>
          ) : null}

          {step === 'applying' || step === 'done' ? (
            <Stack space="space.150">
              <ProgressBar value={progress.total ? progress.done / progress.total : 0} />
              {step === 'done' && !error ? (
                <SectionMessage appearance={failed.length ? 'warning' : 'success'} title={failed.length ? `Done, with ${plural(failed.length, 'problem')}` : 'Done'}>
                  <Text>{progress.results.filter((r) => r.ok).length} of {progress.total} updates made.{p?.newPOs.length ? ' Arrivals will ask the new POs\' suppliers for dates in working hours.' : ''}</Text>
                </SectionMessage>
              ) : <Text>Working… {progress.done} of {progress.total || '…'}</Text>}
              <List type="unordered">
                {progress.results.map((r, i) => <ListItem key={i}><Text color={r.ok ? 'color.text' : 'color.text.danger'}>{r.text}</Text></ListItem>)}
              </List>
            </Stack>
          ) : null}
        </Stack>
      </ModalBody>
      <ModalFooter>
        {step === 'input' ? (
          <>
            <Button appearance="subtle" onClick={() => onClose(false)}>Cancel</Button>
            <Button appearance="primary" isDisabled={!text.trim() || busy} onClick={() => doPreview()}>{busy ? 'Reading…' : 'Preview changes'}</Button>
          </>
        ) : null}
        {step === 'preview' ? (
          <>
            <Button appearance="subtle" onClick={() => setStep('input')}>Back</Button>
            <Button appearance="primary" isDisabled={busy || nothing} onClick={apply}>{nothing ? 'Nothing to change' : 'Apply'}</Button>
          </>
        ) : null}
        {step === 'done' ? <Button appearance="primary" onClick={() => onClose(true)}>Close</Button> : null}
      </ModalFooter>
    </Modal>
  );
}

// ---------- page ----------
const TABS = ['needsYou', 'atRisk', 'open', 'all'];

function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState(0);
  const [importing, setImporting] = useState(false);

  const load = async (pickTab) => {
    setError(null);
    try {
      const d = await invoke('queue.load');
      setData(d);
      if (pickTab && d?.counts) setTab(d.counts.needsYou ? 0 : d.counts.atRisk ? 1 : 2);
    } catch (e) {
      setError(String(e?.message || e));
    }
  };
  useEffect(() => { load(true); }, []);

  const lists = useMemo(() => {
    const rows = data?.rows || [];
    return {
      needsYou: needsRows(rows),
      atRisk: lineRows(rows.filter((r) => r.riskKey === 'late' || r.riskKey === 'atRisk')),
      open: lineRows(rows.filter((r) => r.riskKey !== 'done')),
      all: lineRows(rows),
    };
  }, [data]);

  if (error) return <SectionMessage appearance="error" title="Couldn't load Arrivals"><Text>{error}</Text></SectionMessage>;
  if (!data) return <Spinner label="Loading open purchase orders" />;
  if (!data.setup) {
    return <EmptyState header="Arrivals isn't set up yet" description="A Jira admin can set it up in Jira settings › Apps › Arrivals setup. With the sample project it takes about a minute." />;
  }
  if (data.elsewhere) {
    return (
      <Stack space="space.100" alignInline="center">
        <EmptyState header={`Arrivals follows up purchase orders in ${data.elsewhere.name}`} description="This service project has none. The open-order list is in that project's sidebar." />
        <Link href={data.elsewhere.href}>Open the list in {data.elsewhere.name}</Link>
      </Stack>
    );
  }
  const c = data.counts;
  const labels = [`Needs you (${c.needsYou})`, `At risk (${c.atRisk})`, `All open (${c.open})`, 'All'];

  return (
    <Stack space="space.300">
      <Inline spread="space-between" alignBlock="center" space="space.200">
        <Text>
          {c.needsYou ? `${plural(c.needsYou, 'PO needs', 'POs need')} you. ` : 'Nothing needs you. '}
          Arrivals is following up {plural(c.handledByArrivals, 'PO')} with suppliers.
          {c.atRisk ? ` ${plural(c.atRisk, 'open line is', 'open lines are')} late or at risk.` : ''}
        </Text>
        <Inline space="space.100">
          <Button onClick={() => setImporting(true)}>Update from open-PO report</Button>
          <Button appearance="subtle" onClick={() => load(false)}>Refresh</Button>
        </Inline>
      </Inline>

      <Tabs id="arrivals-tabs" selected={tab} onChange={(i) => setTab(i)}>
        <TabList>
          {labels.map((l) => <Tab key={l}>{l}</Tab>)}
        </TabList>
        {TABS.map((t) => (
          <TabPanel key={t}>
            <Stack space="space.150">
              <DynamicTable
                head={t === 'needsYou' ? NEEDS_HEAD : LINE_HEAD}
                rows={lists[t]}
                rowsPerPage={25}
                emptyView={<Text color="color.text.subtle">{t === 'needsYou' ? `Nothing needs you right now. Arrivals is following up ${plural(c.handledByArrivals, 'PO')} with suppliers.` : t === 'atRisk' ? 'No open line is late or at risk.' : 'No lines here.'}</Text>}
              />
            </Stack>
          </TabPanel>
        ))}
      </Tabs>

      <Text size="small" color="color.text.subtle">Needed: the date the line must be at your dock. Promised: the supplier's own words, as a dock date. Expected: the promise adjusted by how this supplier has kept past promises, or their usual lead time when there's no promise yet.</Text>

      <ModalTransition>
        {importing ? <ImportModal canSample={Boolean(data.sample)} onClose={(changed) => { setImporting(false); if (changed) load(false); }} /> : null}
      </ModalTransition>
    </Stack>
  );
}

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
