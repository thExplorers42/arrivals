import React, { useEffect, useMemo, useState } from 'react';
import ForgeReconciler, {
  Box, Button, Checkbox, DynamicTable, FilePicker, Heading, Inline, Label, Link, LinkButton, List, ListItem, LoadingButton, Lozenge, Modal, ModalBody,
  ModalFooter, ModalHeader, ModalTitle, ModalTransition, Pressable, ProgressBar, SectionMessage, Select, Stack, StackBarChart, TextArea, xcss,
} from '@forge/react';
import { Text } from './Text.jsx';
import { invoke, router } from '@forge/bridge';
import { errorText } from './text.js';
import { DeliveryTimeline } from './Timeline.jsx';
import { STATUS_COLORS } from './status.js';
import { Empty, Loading, LoadError } from './States.jsx';
import { Tour } from './Tour.jsx';
import { LIST_TOUR } from './tours.jsx';
import { datesTable } from './datesTable.js';

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// ---------- the open-order list ----------
const LINE_HEAD = {
  cells: [
    { key: 'po', content: 'PO', isSortable: true, width: 11 },
    { key: 'supplier', content: 'Supplier', isSortable: true, width: 17 },
    { key: 'material', content: 'Material', width: 21 },
    { key: 'need', content: 'Needed', isSortable: true, width: 11 },
    { key: 'promised', content: 'Promised', width: 16 },
    { key: 'expected', content: 'Expected', isSortable: true, width: 11 },
    { key: 'status', content: 'Status', width: 13 },
  ],
};
const RECEIVED_HEAD = {
  cells: [
    { key: 'po', content: 'PO', isSortable: true, width: 13 },
    { key: 'supplier', content: 'Supplier', isSortable: true, width: 25 },
    { key: 'material', content: 'Material', width: 32 },
    { key: 'need', content: 'Needed', isSortable: true, width: 15 },
    { key: 'received', content: 'Received', isSortable: true, width: 15 },
  ],
};
const NEEDS_HEAD = {
  cells: [
    { key: 'po', content: 'PO', width: 20 },
    { key: 'why', content: 'What needs you', width: 43 },
    { key: 'need', content: 'Needed', width: 12 },
    { key: 'expected', content: 'Expected', width: 12 },
    { key: 'status', content: 'Status', width: 13 },
  ],
};

const HEADS = { needsYou: NEEDS_HEAD, received: RECEIVED_HEAD };

function poCell(r) {
  return (
    <Stack space="space.0">
      <Link href={`/browse/${r.key}`}>{r.po}</Link>
      {r.lines > 1 ? <Text size="small" color="color.text.subtle">Line {r.line}</Text> : null}
    </Stack>
  );
}

/** What every line table starts with: which PO, whose, what, and when it's needed. */
const lineCells = (r) => [
  { key: `${r.po}-${String(r.line).padStart(4, '0')}`, content: poCell(r) },
  { key: r.supplier, content: <Text>{r.supplier}</Text> },
  { key: 'm', content: <Stack space="space.0"><Text>{r.material}</Text><Text size="small" color="color.text.subtle">{r.qty}</Text></Stack> },
  { key: r.needIso, content: <Text>{r.need}</Text> },
];

function lineRows(rows) {
  return rows.map((r) => ({
    key: `${r.key}-${r.line}`,
    cells: [
      ...lineCells(r),
      { key: 'p', content: <Text>{r.promised}</Text> },
      { key: r.expectedIso || '9999', content: <Text weight="semibold">{r.expected}</Text> },
      { key: 's', content: <Lozenge appearance={r.risk.type}>{r.risk.label}</Lozenge> },
    ],
  }));
}

const receivedRows = (rows) => rows.map((r) => ({
  key: `${r.key}-${r.line}`,
  cells: [...lineCells(r), { key: r.receivedIso || '', content: <Text weight="semibold">{r.receivedOn}</Text> }],
}));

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
      setError(errorText(e));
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
      setError(errorText(e));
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
      setError(errorText(e));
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
      setError(errorText(e));
      setStep('done');
    }
  };

  const p = preview?.ok ? preview : null;
  const failed = progress.results.filter((r) => !r.ok);
  const nothing = p && !p.newPOs.length && !p.changes.length && !(receiveMissing && p.missing.length);
  return (
    <Modal onClose={() => onClose(step === 'done')} width="large">
      <ModalHeader><ModalTitle>Import orders</ModalTitle></ModalHeader>
      <ModalBody>
        <Stack space="space.200">
          {error ? <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage> : null}

          {step === 'input' ? (
            <Stack space="space.150">
              <Text>Upload or paste the open-PO report from your ERP. You review every change before it's saved.</Text>
              {preview && !preview.ok ? (
                <SectionMessage appearance="warning" title="Some columns are missing">
                  <Text>Arrivals needs these columns: {preview.missing.join(', ')}. It found: {preview.found.join(', ') || 'none'}.</Text>
                </SectionMessage>
              ) : null}
              <FilePicker label="Upload a CSV" description="CSV or tab-separated text, with a header row" onChange={onFile} />
              <TextArea value={text} onChange={(e) => { setText(e.target.value); setSample(false); }} minimumRows={6} resize="vertical" placeholder="Or paste the report here, with its header row" />
              <Text size="small" color="color.text.subtle">Required columns: PO, item, supplier, description, quantity, delivery date. New suppliers also need an email. An SAP ME2N export works as it is.</Text>
              {canSample ? <Inline><Button isDisabled={busy} onClick={useSample}>Use an example report</Button></Inline> : null}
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
              {step === 'applying' ? <ProgressBar value={progress.total ? progress.done / progress.total : 0} ariaLabel="Import progress" /> : null}
              {step === 'done' && !error ? (
                <SectionMessage appearance={failed.length ? 'warning' : 'success'} title={failed.length ? `Done, with ${plural(failed.length, 'problem')}` : 'Done'}>
                  <Text>{progress.results.filter((r) => r.ok).length} of {progress.total} updates made.{p?.newPOs.length ? ' Arrivals will ask the new POs\' suppliers for dates in working hours.' : ''}</Text>
                </SectionMessage>
              ) : <Text>{step === 'done' ? `Stopped after ${progress.done} of ${progress.total}.` : progress.total ? `Importing… ${progress.done} of ${progress.total}` : 'Importing…'}</Text>}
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
            <Button appearance="primary" isDisabled={busy || nothing} onClick={apply}>{nothing ? 'Nothing to import' : 'Import'}</Button>
          </>
        ) : null}
        {step === 'done' ? <Button appearance="primary" onClick={() => onClose(true)}>Close</Button> : null}
      </ModalFooter>
    </Modal>
  );
}

// ---------- dates back to the ERP ----------
function DatesModal({ rows, onClose }) {
  const { count, text } = datesTable(rows);
  return (
    <Modal onClose={onClose} width="large">
      <ModalHeader><ModalTitle>Copy dates</ModalTitle></ModalHeader>
      <ModalBody>
        <Stack space="space.150">
          <Text>{plural(count, 'open line')}, ready to paste into Excel. Select all the text in the box and copy it.</Text>
          <Label labelFor="dates-to-copy">Dates</Label>
          <TextArea id="dates-to-copy" autoFocus value={text} isReadOnly isMonospaced minimumRows={12} resize="vertical" />
        </Stack>
      </ModalBody>
      <ModalFooter><Button appearance="primary" onClick={onClose}>Close</Button></ModalFooter>
    </Modal>
  );
}

// ---------- page ----------
// Four of these are the count tiles; "All open" and "Received" are the two buttons above the table.
const VIEWS = [
  { key: 'needsYou', label: 'Needs you', empty: 'Nothing needs you', hint: 'POs that need a decision appear here.' },
  { key: 'late', label: 'Late', empty: 'Nothing is late', hint: 'Lines expected after their need date appear here.' },
  { key: 'atRisk', label: 'At risk', empty: 'Nothing is at risk', hint: 'Lines that could miss their need date appear here.' },
  { key: 'onTrack', label: 'On track', empty: 'Nothing is on track yet', hint: 'Lines expected in time appear here.' },
  { key: 'open', label: 'All open', empty: 'No open orders', hint: 'Import the open-PO report from your ERP to start.' },
  { key: 'received', label: 'Received', empty: 'Nothing received yet', hint: 'Lines move here when they arrive.' },
];

const tile = {
  borderStyle: 'solid', borderWidth: 'border.width', borderRadius: 'border.radius', paddingBlock: 'space.150', paddingInline: 'space.200',
  width: '100%', textAlign: 'left',
};
const tileIdle = xcss({ ...tile, borderColor: 'color.border', backgroundColor: 'elevation.surface', ':hover': { backgroundColor: 'elevation.surface.hovered' } });
const tileOn = xcss({ ...tile, borderColor: 'color.border.selected', backgroundColor: 'color.background.selected' });
const grow = xcss({ flexGrow: '1', width: '20%', minWidth: '140px' });
const wide = xcss({ flexGrow: '3', width: '60%', minWidth: '320px' });
const side = xcss({ flexGrow: '1', width: '28%', minWidth: '260px' });

function CountTile({ label, count, unit, lozenge, isSelected, onClick }) {
  return (
    <Box xcss={grow}>
      <Pressable xcss={isSelected ? tileOn : tileIdle} onClick={onClick}>
        <Stack space="space.075" alignInline="start">
          <Lozenge appearance={lozenge}>{label}</Lozenge>
          <Inline space="space.075" alignBlock="baseline">
            <Heading size="large" as="span">{String(count)}</Heading>
            <Text color="color.text.subtle">{unit}</Text>
          </Inline>
        </Stack>
      </Pressable>
    </Box>
  );
}

function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [shown, setShown] = useState('needsYou');
  const [refreshing, setRefreshing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [touring, setTouring] = useState(false);
  const [copying, setCopying] = useState(false);

  const load = async (first) => {
    setError(null); setRefreshing(true);
    try {
      const d = await invoke('queue.load');
      setData(d);
      if (first && d?.counts) {
        setShown(d.counts.needsYou ? 'needsYou' : d.counts.late ? 'late' : d.counts.risk ? 'atRisk' : 'open');
        if (d.tour) setTouring(true);
      }
    } catch (e) {
      setError(errorText(e));
    } finally {
      setRefreshing(false);
    }
  };
  useEffect(() => { load(true); }, []);

  const lists = useMemo(() => {
    const rows = data?.rows || [];
    const of = (k) => lineRows(rows.filter((r) => r.riskKey === k));
    return {
      needsYou: needsRows(rows), late: of('late'), atRisk: of('atRisk'), onTrack: of('onTrack'), received: receivedRows(rows.filter((r) => r.riskKey === 'done')),
      open: lineRows(rows.filter((r) => r.riskKey !== 'done')),
    };
  }, [data]);

  if (!data) return error && !refreshing ? <LoadError title="Couldn't load your orders" text={error} onRetry={() => load(true)} /> : <Loading label="Loading your orders" />;
  if (!data.setup) {
    return <Empty title="Set up Arrivals" text="A Jira admin connects a service project in Jira settings › Apps › Arrivals setup. Open orders then appear here." />;
  }
  if (data.elsewhere) {
    return (
      <Empty
        title={`Open orders are in ${data.elsewhere.name}`} text="Arrivals follows up purchase orders in that service project."
        action={<LinkButton appearance="primary" href={data.elsewhere.href}>Go to {data.elsewhere.name}</LinkButton>}
      />
    );
  }
  const c = data.counts;
  const show = (key) => () => setShown(key);
  const on = (key) => shown === key;
  const view = VIEWS.find((v) => v.key === shown);
  const importModal = (
    <ModalTransition>
      {importing ? <ImportModal canSample={Boolean(data.sample)} onClose={(changed) => { setImporting(false); if (changed) load(false); }} /> : null}
    </ModalTransition>
  );
  const tour = <Tour screen="list" steps={LIST_TOUR} isOpen={touring} onClose={() => setTouring(false)} />;
  if (!data.rows.length) {
    return (
      <Stack space="space.200">
        <Empty title="Import your open orders" text="Add the open-PO report from your ERP. Arrivals asks each supplier for delivery dates and shows what's late here." action={<Button appearance="primary" onClick={() => setImporting(true)}>Import orders</Button>} />
        {importModal}{tour}
      </Stack>
    );
  }

  return (
    <Stack space="space.300">
      <Inline spread="space-between" alignBlock="center" space="space.200">
        <Text color="color.text.subtle">{plural(c.handledByArrivals, 'PO')} followed up automatically</Text>
        <Inline space="space.100">
          <Button appearance="subtle" onClick={() => setTouring(true)}>Take the tour</Button>
          <LoadingButton isLoading={refreshing} onClick={() => load(false)}>Refresh</LoadingButton>
          <Button appearance="primary" onClick={() => setImporting(true)}>Import orders</Button>
        </Inline>
      </Inline>

      {error ? <SectionMessage appearance="error" title="Couldn't refresh"><Text>{error}</Text></SectionMessage> : null}

      <Inline space="space.150" rowSpace="space.150" shouldWrap>
        <CountTile label="Needs you" lozenge="new" count={c.needsYou} unit={c.needsYou === 1 ? 'PO' : 'POs'} isSelected={on('needsYou')} onClick={show('needsYou')} />
        <CountTile label="Late" lozenge="removed" count={c.late} unit={c.late === 1 ? 'line' : 'lines'} isSelected={on('late')} onClick={show('late')} />
        <CountTile label="At risk" lozenge="moved" count={c.risk} unit={c.risk === 1 ? 'line' : 'lines'} isSelected={on('atRisk')} onClick={show('atRisk')} />
        <CountTile label="On track" lozenge="success" count={c.onTrack} unit={c.onTrack === 1 ? 'line' : 'lines'} isSelected={on('onTrack')} onClick={show('onTrack')} />
      </Inline>

      {data.timeline ? (
        <Inline space="space.400" rowSpace="space.300" shouldWrap alignBlock="start">
          <Box xcss={wide}>
            <Stack space="space.100">
              <Heading size="small">Most urgent deliveries</Heading>
              <DeliveryTimeline data={data.timeline} onOpen={(key) => router.navigate(`/browse/${key}`)} />
            </Stack>
          </Box>
          <Box xcss={side}>
            <Stack space="space.100">
              <Heading size="small">Open lines by week needed</Heading>
              <StackBarChart data={data.weeks} xAccessor="week" yAccessor="lines" colorAccessor="status" colorPalette={STATUS_COLORS} height={300} showBorder={false} hideMenu />
            </Stack>
          </Box>
        </Inline>
      ) : null}

      <Stack space="space.100">
        <Inline spread="space-between" alignBlock="center" space="space.200">
          <Heading size="small">{view.label}</Heading>
          <Inline space="space.100">
            <Button appearance="subtle" isSelected={on('open')} onClick={show('open')}>All open</Button>
            <Button appearance="subtle" isSelected={on('received')} onClick={show('received')}>Received</Button>
            {data.counts.open ? <Button onClick={() => setCopying(true)}>Copy dates</Button> : null}
          </Inline>
        </Inline>
        {lists[shown].length
          ? <DynamicTable key={shown} head={HEADS[shown] || LINE_HEAD} rows={lists[shown]} rowsPerPage={25} />
          : <Empty title={view.empty} text={view.hint} />}
      </Stack>

      {importModal}
      <ModalTransition>{copying ? <DatesModal rows={data.rows} onClose={() => setCopying(false)} /> : null}</ModalTransition>
      {tour}
    </Stack>
  );
}

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
