import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box, Button, DatePicker, Heading, Inline, Label, Lozenge, Modal, ModalBody, ModalFooter, ModalHeader,
  ModalTitle, ModalTransition, ProgressBar, ProgressTracker, SectionMessage, Select, Spinner, Stack, Strong, Tab, TabList,
  TabPanel, Tabs, Text, TextArea, Textfield, xcss,
} from '@forge/react';
import { invoke } from '@forge/bridge';
import { errorText } from './text.js';
import { DeliveryTimeline } from './Timeline.jsx';
import { Tour } from './Tour.jsx';
import { PANEL_TOUR } from './tours.jsx';

// The Arrivals panel sits in the request's narrow right-hand column (about 320 px), so everything
// stacks: no side-by-side label columns, short lozenges, one primary button at most.
const card = xcss({ borderColor: 'color.border', borderStyle: 'solid', borderWidth: 'border.width', borderRadius: 'border.radius', padding: 'space.150' });
const needsYouCard = xcss({ backgroundColor: 'color.background.discovery', borderRadius: 'border.radius', padding: 'space.150' });
const factLabel = xcss({ minWidth: '72px' });
const factValue = xcss({ flexGrow: '1' });
const tabBody = xcss({ paddingBlockStart: 'space.150', width: '100%' });
const quoteBox = xcss({ borderLeftColor: 'color.border.bold', borderLeftStyle: 'solid', borderLeftWidth: 'border.width.outline', paddingLeft: 'space.100' });

const HOW = [
  { label: 'Phone call', value: 'phone' },
  { label: 'Email to me', value: 'email' },
  { label: 'Text or chat message', value: 'text' },
  { label: 'In person', value: 'meeting' },
];

function Quote({ q }) {
  const by = [q.by, q.how && q.how !== 'email' ? `by ${q.how}` : null, q.day].filter(Boolean).join(', ');
  return (
    <Box xcss={quoteBox}>
      <Text size="small">“{q.text}”{by ? ` — ${by}` : ''}</Text>
    </Box>
  );
}

function Fact({ label, children }) {
  return (
    <Inline space="space.100" alignBlock="start">
      <Box xcss={factLabel}><Text color="color.text.subtle">{label}</Text></Box>
      <Box xcss={factValue}><Text>{children}</Text></Box>
    </Inline>
  );
}

function LineBlock({ line, multi }) {
  return (
    <Box xcss={card}>
      <Stack space="space.100">
        <Inline spread="space-between" alignBlock="center" space="space.100">
          <Text weight="semibold">{multi ? `Line ${line.no} · ` : ''}{line.qty}</Text>
          <Lozenge appearance={line.risk.type}>{line.risk.label}</Lozenge>
        </Inline>
        <Text>{line.description}</Text>
        <Stack space="space.050">
          <Fact label="Needed"><Strong>{line.need}</Strong>{line.neededFor ? ` for ${line.neededFor}` : ''}</Fact>
          {line.state === 'received' ? null : <Fact label="Promised"><Strong>{line.promised}</Strong></Fact>}
          {line.state === 'received' ? null : <Fact label="Expected"><Strong>{line.expected}</Strong>{line.upTo ? `, up to ${line.upTo}` : ''}</Fact>}
          {line.received ? <Fact label="Received">{line.received}</Fact> : null}
        </Stack>
        {line.quotes.map((q, i) => <Quote key={i} q={q} />)}
        {line.why.map((w, i) => <Text key={i} size="small" color="color.text.subtle">{w}</Text>)}
        {line.slips > 1 ? <Text size="small" color="color.text.warning">The supplier has moved this date {line.slips} times.</Text> : null}
      </Stack>
    </Box>
  );
}

function SupplierRecord({ view }) {
  const p = view.supplier?.promises;
  return (
    <Stack space="space.100">
      <Stack space="space.0">
        <Text weight="semibold">{view.supplierName}</Text>
        {view.contactName ? <Text size="small" color="color.text.subtle">{view.contactName}</Text> : null}
      </Stack>
      {p ? (
        <Stack space="space.075">
          <Text>{p.kept} of {p.n} promises kept</Text>
          <ProgressBar value={p.kept / p.n} appearance={view.supplier.reliable ? 'success' : 'default'} ariaLabel={`${p.kept} of ${p.n} promises kept`} />
          {p.lateBy ? <Text size="small" color="color.text.subtle">Typically {p.lateBy} {p.lateBy === 1 ? 'day' : 'days'} late</Text> : null}
        </Stack>
      ) : <Text color="color.text.subtle">Promises appear here after the first delivery.</Text>}
      {view.supplier?.usual ? <Text size="small">{view.supplier.usual}</Text> : null}
    </Stack>
  );
}

function App() {
  const [view, setView] = useState(null);
  const [touring, setTouring] = useState(false);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [modal, setModal] = useState(null);
  const [text, setText] = useState('');
  const [how, setHow] = useState(HOW[0]);
  const [recv, setRecv] = useState({ line: null, qty: '', date: '' });

  const run = async (label, fn) => {
    setBusy(label); setError(null); setNotice(null);
    try {
      const v = await fn();
      if (v) setView(v);
      return v;
    } catch (e) {
      setError(errorText(e));
      return null;
    } finally {
      setBusy(null);
    }
  };

  useEffect(() => { run('load', () => invoke('panel.load')).then((v) => { if (v?.tour && v.tracked) setTouring(true); }); }, []);

  if (!view) return error ? <SectionMessage appearance="error" title="Couldn't load delivery dates"><Text>{error}</Text></SectionMessage> : <Spinner label="Loading delivery dates" />;
  if (!view.tracked) return <Text color="color.text.subtle">Arrivals isn't tracking this request.</Text>;

  const multi = view.lines.length > 1;
  const a = view.actions;
  const decide = (decision, extra = {}) => run(decision, () => invoke('panel.decide', { decision, ...extra }));
  const openExpedite = async () => {
    setText(''); setModal('expedite');
    try {
      const d = await invoke('panel.expediteDraft', { lineNo: a.expediteLine });
      setText(typeof d?.text === 'string' ? d.text : '');
    } catch (e) {
      setText('');
    }
  };
  const submitElsewhere = async () => {
    const v = await run('elsewhere', () => invoke('panel.elsewhere', { text, how: how.value }));
    if (v) {
      setModal(null); setText('');
      const r = v.reading;
      setNotice(r?.needsHuman ? `Recorded. It needs you: ${r.reasons?.[0] || 'please review'}.` : r?.changes?.length ? `Recorded. ${r.changes.map((c) => `Line ${c.no}: ${c.text}.`).join(' ')}` : 'Recorded. There were no new dates in it.');
    }
  };
  const isBusy = Boolean(busy);
  const needsYou = view.handler.who === 'you' && view.lozenge.label === 'Needs you';

  // The handling box: who has this PO now, and the one or two things that make sense next.
  const buttons = [];
  if (needsYou) {
    if (a.expedite) buttons.push(<Button key="x" appearance="primary" isDisabled={isBusy} onClick={openExpedite}>Ask to expedite</Button>);
    if (a.accept) buttons.push(<Button key="a" appearance={a.expedite ? 'default' : 'primary'} isDisabled={isBusy} onClick={() => decide('accept')}>{busy === 'accept' ? 'Saving…' : 'Accept the new date'}</Button>);
    else buttons.push(<Button key="b" isDisabled={isBusy} onClick={() => decide('handBack')}>{busy === 'handBack' ? 'Handing back…' : 'Hand back to Arrivals'}</Button>);
    buttons.push(<Button key="h" appearance="subtle" isDisabled={isBusy} onClick={() => decide('handle')}>I'll handle it</Button>);
  } else if (a.primary === 'handBack') {
    buttons.push(<Button key="b" isDisabled={isBusy} onClick={() => decide('handBack')}>{busy === 'handBack' ? 'Handing back…' : 'Hand back to Arrivals'}</Button>);
  } else if (a.askNow) {
    buttons.push(<Button key="n" isDisabled={isBusy} onClick={() => run('askNow', () => invoke('panel.askNow'))}>{busy === 'askNow' ? 'Asking…' : 'Ask now'}</Button>);
    if (a.handle) buttons.push(<Button key="h" appearance="subtle" isDisabled={isBusy} onClick={() => decide('handle')}>I'll handle it</Button>);
  }

  return (
    <Stack space="space.200">
      <Stack space="space.075">
        <Inline><Lozenge appearance={view.lozenge.type} isBold>{view.lozenge.label}</Lozenge></Inline>
        <Heading size="small">{view.headline}</Heading>
        {view.sub ? <Text color="color.text.subtle">{view.sub}</Text> : null}
      </Stack>

      {view.timeline ? <DeliveryTimeline data={view.timeline} /> : null}
      <ProgressTracker items={view.stages} spacing="compact" animated={false} label="Follow-up progress" />

      {error ? <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage> : null}
      {notice ? <SectionMessage appearance="success"><Text>{notice}</Text></SectionMessage> : null}

      <Box xcss={needsYou ? needsYouCard : card}>
        <Stack space="space.100">
          <Text weight="semibold">{view.handler.label}</Text>
          {view.handler.text ? <Text>{view.handler.text}</Text> : null}
          {needsYou && view.handler.quote ? <Quote q={view.handler.quote} /> : null}
          {view.handler.next ? <Text size="small" color="color.text.subtle">{view.handler.next}</Text> : null}
          {/* Wraps: three buttons are wider than Jira's right column, and a row that can't wrap widens the whole panel. */}
          {buttons.length ? <Inline space="space.100" rowSpace="space.100" shouldWrap>{buttons}</Inline> : null}
        </Stack>
      </Box>

      <Inline space="space.100" rowSpace="space.100" shouldWrap>
        <Button onClick={() => { setText(''); setModal('elsewhere'); }}>Add supplier update</Button>
        {view.lines.some((l) => l.open > 0) ? (
          <Button appearance="subtle" onClick={() => { setRecv({ line: view.lines.find((l) => l.open > 0)?.no || view.lines[0].no, qty: '', date: '' }); setModal('receive'); }}>Mark received</Button>
        ) : null}
      </Inline>

      <Tabs id="arrivals-po-tabs">
        <TabList>
          <Tab>Details</Tab>
          <Tab>Supplier</Tab>
          <Tab>Activity</Tab>
        </TabList>
        <TabPanel>
          <Box xcss={tabBody}>
            <Stack space="space.100">
              {view.lines.map((l) => <LineBlock key={l.no} line={l} multi={multi} />)}
              {view.why?.length ? view.why.map((w, i) => <Text key={i} size="small" color="color.text.subtle">{w}</Text>) : null}
            </Stack>
          </Box>
        </TabPanel>
        <TabPanel>
          <Box xcss={tabBody}><SupplierRecord view={view} /></Box>
        </TabPanel>
        <TabPanel>
          <Box xcss={tabBody}>
            <Stack space="space.100">
              {view.log.length ? view.log.map((e) => (
                <Inline key={e.id} space="space.100" spread="space-between" alignBlock="start">
                  <Stack space="space.0">
                    <Text color={e.undone ? 'color.text.disabled' : 'color.text'}>{e.text}{e.undone ? ' (undone)' : ''}</Text>
                    <Text size="small" color="color.text.subtle">{[e.by, e.day].filter(Boolean).join(' · ')}</Text>
                  </Stack>
                  {e.canUndo ? <Button appearance="subtle" spacing="compact" isDisabled={isBusy} onClick={() => decide('undo', { text: e.id })}>Undo</Button> : null}
                </Inline>
              )) : <Text color="color.text.subtle">Questions, replies and receipts appear here.</Text>}
              {view.lastReading ? <Text size="small" color="color.text.subtle">Supplier replies are read by AI.</Text> : null}
            </Stack>
          </Box>
        </TabPanel>
      </Tabs>

      <Inline><Button appearance="subtle" spacing="compact" onClick={() => setTouring(true)}>Take the tour</Button></Inline>

      <Tour screen="panel" steps={PANEL_TOUR} isOpen={touring} onClose={() => setTouring(false)} />
      <ModalTransition>
        {modal === 'elsewhere' ? (
          <Modal onClose={() => setModal(null)}>
            <ModalHeader><ModalTitle>Add supplier update</ModalTitle></ModalHeader>
            <ModalBody>
              <Stack space="space.150">
                <Label labelFor="how">How did they tell you?</Label>
                <Select inputId="how" options={HOW} value={how} onChange={(o) => setHow(o)} />
                <Label labelFor="said">What they said</Label>
                <TextArea id="said" value={text} onChange={(e) => setText(e.target.value)} placeholder="2,000 ship Friday, the rest the week after" />
                <Text size="small" color="color.text.subtle">The dates update, and {view.contactName || 'the supplier'} gets a written confirmation.</Text>
              </Stack>
            </ModalBody>
            <ModalFooter>
              <Button appearance="subtle" onClick={() => setModal(null)}>Cancel</Button>
              <Button appearance="primary" isDisabled={!String(text || '').trim() || isBusy} onClick={submitElsewhere}>{busy === 'elsewhere' ? 'Reading…' : 'Add'}</Button>
            </ModalFooter>
          </Modal>
        ) : null}
        {modal === 'expedite' ? (
          <Modal onClose={() => setModal(null)}>
            <ModalHeader><ModalTitle>Ask {view.supplierName} to expedite</ModalTitle></ModalHeader>
            <ModalBody>
              <Stack space="space.150">
                <Text>Sent from you to {view.contactName || 'the supplier'} in the request thread. You handle the PO from here.</Text>
                <TextArea minimumRows={9} resize="vertical" value={text} onChange={(e) => setText(e.target.value)} />
              </Stack>
            </ModalBody>
            <ModalFooter>
              <Button appearance="subtle" onClick={() => setModal(null)}>Cancel</Button>
              <Button appearance="primary" isDisabled={!String(text || '').trim() || isBusy} onClick={async () => { const v = await decide('expedite', { text }); if (v) { setModal(null); setNotice('Sent. You are handling this PO now.'); } }}>{busy === 'expedite' ? 'Sending…' : 'Send'}</Button>
            </ModalFooter>
          </Modal>
        ) : null}
        {modal === 'receive' ? (
          <Modal onClose={() => setModal(null)}>
            <ModalHeader><ModalTitle>Mark received</ModalTitle></ModalHeader>
            <ModalBody>
              <Stack space="space.150">
                {multi ? (
                  <>
                    <Label labelFor="line">Line</Label>
                    <Select inputId="line" options={view.lines.filter((l) => l.open > 0).map((l) => ({ label: `Line ${l.no} · ${l.description}`, value: l.no }))} onChange={(o) => setRecv({ ...recv, line: o.value })} />
                  </>
                ) : null}
                <Label labelFor="qty">Quantity (empty for all)</Label>
                <Textfield id="qty" type="number" value={recv.qty} onChange={(e) => setRecv({ ...recv, qty: e.target.value })} />
                <Label labelFor="date">Date (empty for today)</Label>
                <DatePicker id="date" value={recv.date} onChange={(d) => setRecv({ ...recv, date: d })} />
              </Stack>
            </ModalBody>
            <ModalFooter>
              <Button appearance="subtle" onClick={() => setModal(null)}>Cancel</Button>
              <Button appearance="primary" isDisabled={isBusy} onClick={async () => { const v = await decide('receive', { lineNo: recv.line, qty: recv.qty === '' ? null : Number(recv.qty), date: recv.date || null }); if (v) { setModal(null); setNotice('Recorded.'); } }}>{busy === 'receive' ? 'Saving…' : 'Mark received'}</Button>
            </ModalFooter>
          </Modal>
        ) : null}
      </ModalTransition>
    </Stack>
  );
}

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
