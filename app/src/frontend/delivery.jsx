import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box, Button, DatePicker, Heading, Inline, Label, Lozenge, Modal, ModalBody, ModalFooter, ModalHeader,
  ModalTitle, ModalTransition, ProgressBar, ProgressTracker, SectionMessage, Select, Stack, Strong, Tab, TabList,
  TabPanel, Tabs, TextArea, Textfield, xcss,
} from '@forge/react';
import { Text } from './Text.jsx';
import { invoke } from '@forge/bridge';
import { errorText } from './text.js';
import { DeliveryTimeline } from './Timeline.jsx';
import { Loading, LoadError } from './States.jsx';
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

/** A label right above its field, the same in every dialog. */
const Field = ({ id, label, children }) => (
  <Stack space="space.050">
    <Label labelFor={id}>{label}</Label>
    {children}
  </Stack>
);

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
      {view.supplier?.usual ? <Text size="small" color="color.text.subtle">{view.supplier.usual}</Text> : null}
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
  const [drafting, setDrafting] = useState(false);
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

  const load = () => run('load', () => invoke('panel.load')).then((v) => { if (v?.tour && v.tracked) setTouring(true); });
  useEffect(() => { load(); }, []);

  if (!view) return error ? <LoadError title="Couldn't load the delivery dates" text={error} onRetry={load} /> : <Loading label="Loading delivery dates" />;
  if (!view.tracked) return <Text color="color.text.subtle">Arrivals isn't tracking this request. It follows the orders you bring in with Import orders.</Text>;

  const multi = view.lines.length > 1;
  const a = view.actions;
  const decide = (decision, extra = {}) => run(decision, () => invoke('panel.decide', { decision, ...extra }));
  const openExpedite = async () => {
    setText(''); setError(null); setDrafting(true); setModal('expedite');
    try {
      const d = await invoke('panel.expediteDraft', { lineNo: a.expediteLine });
      setText(typeof d?.text === 'string' ? d.text : '');
    } catch (e) {
      setError(`Couldn't write the draft. Type your own message. ${errorText(e)}`);
    } finally {
      setDrafting(false);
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
  // A failed action shows its reason where the person is looking: in the open dialog, or in the panel.
  const problem = error ? <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage> : null;
  const closeModal = () => { setModal(null); setError(null); };
  const openLines = view.lines.filter((l) => l.open > 0);
  const lineOption = (l) => ({ label: `Line ${l.no} · ${l.description}`, value: l.no });
  const received = view.handler.who === 'nobody';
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
        {view.sub && !needsYou ? <Text color="color.text.subtle">{view.sub}</Text> : null}
      </Stack>

      {/* Nothing is left to follow up on a received PO: no timeline, tracker, handling box or update button. The tracker
          brings its own space above, so none is added. */}
      {received ? null : (
        <Stack space="space.0">
          {view.timeline ? <DeliveryTimeline data={view.timeline} /> : null}
          <ProgressTracker items={view.stages} spacing="compact" animated={false} label="Follow-up progress" />
        </Stack>
      )}

      {modal ? null : problem}
      {notice ? <SectionMessage appearance="success"><Text>{notice}</Text></SectionMessage> : null}

      {received ? null : <Box xcss={needsYou ? needsYouCard : card}>
        <Stack space="space.100">
          {needsYou ? null : <Text weight="semibold">{view.handler.label}</Text>}
          {view.handler.text ? <Text>{view.handler.text}</Text> : null}
          {needsYou && view.handler.quote ? <Quote q={view.handler.quote} /> : null}
          {view.handler.next ? <Text size="small" color="color.text.subtle">{view.handler.next}</Text> : null}
          {/* Three buttons are wider than Jira's right column, so the main one gets its own row. */}
          {buttons.length > 2 ? (
            <Stack space="space.100">
              <Inline>{buttons[0]}</Inline>
              <Inline space="space.050">{buttons.slice(1)}</Inline>
            </Stack>
          ) : buttons.length ? <Inline space="space.100" rowSpace="space.100" shouldWrap>{buttons}</Inline> : null}
        </Stack>
      </Box>}

      {received ? null : <Inline space="space.100" rowSpace="space.100" shouldWrap>
        <Button onClick={() => { setText(''); setError(null); setModal('elsewhere'); }}>Add supplier update</Button>
        {openLines.length ? (
          <Button appearance="subtle" onClick={() => { setRecv({ line: openLines[0].no, qty: '', date: '' }); setError(null); setModal('receive'); }}>Mark received</Button>
        ) : null}
      </Inline>}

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

      <Inline alignInline="center"><Button appearance="subtle" spacing="compact" onClick={() => setTouring(true)}>Take the tour</Button></Inline>

      <Tour screen="panel" steps={PANEL_TOUR} isOpen={touring} onClose={() => setTouring(false)} />
      <ModalTransition>
        {modal === 'elsewhere' ? (
          <Modal onClose={closeModal}>
            <ModalHeader><ModalTitle>Add supplier update</ModalTitle></ModalHeader>
            <ModalBody>
              <Stack space="space.150">
                <Field id="how" label="How did they tell you?"><Select inputId="how" options={HOW} value={how} onChange={(o) => setHow(o)} /></Field>
                <Field id="said" label="What they said"><TextArea id="said" value={text} onChange={(e) => setText(e.target.value)} placeholder="2,000 ship Friday, the rest the week after" /></Field>
                {problem}
                <Text size="small" color="color.text.subtle">The dates update, and {view.contactName || 'the supplier'} gets a written confirmation.</Text>
              </Stack>
            </ModalBody>
            <ModalFooter>
              <Button appearance="subtle" onClick={closeModal}>Cancel</Button>
              <Button appearance="primary" isDisabled={!String(text || '').trim() || isBusy} onClick={submitElsewhere}>{busy === 'elsewhere' ? 'Reading…' : 'Add update'}</Button>
            </ModalFooter>
          </Modal>
        ) : null}
        {modal === 'expedite' ? (
          <Modal onClose={closeModal}>
            <ModalHeader><ModalTitle>Ask {view.supplierName} to expedite</ModalTitle></ModalHeader>
            <ModalBody>
              <Stack space="space.150">
                <Text>Sent from you to {view.contactName || 'the supplier'} in the request thread. You handle the PO from here.</Text>
                {drafting ? <Loading label="Writing a draft" /> : <TextArea minimumRows={9} resize="vertical" value={text} onChange={(e) => setText(e.target.value)} />}
                {problem}
              </Stack>
            </ModalBody>
            <ModalFooter>
              <Button appearance="subtle" onClick={closeModal}>Cancel</Button>
              <Button appearance="primary" isDisabled={!String(text || '').trim() || isBusy} onClick={async () => { const v = await decide('expedite', { text }); if (v) { setModal(null); setNotice('Sent. You are handling this PO now.'); } }}>{busy === 'expedite' ? 'Sending…' : 'Send'}</Button>
            </ModalFooter>
          </Modal>
        ) : null}
        {modal === 'receive' ? (
          <Modal onClose={closeModal}>
            <ModalHeader><ModalTitle>Mark received</ModalTitle></ModalHeader>
            <ModalBody>
              <Stack space="space.150">
                {multi ? (
                  <Field id="line" label="Line">
                    <Select inputId="line" options={openLines.map(lineOption)} value={openLines.filter((l) => l.no === recv.line).map(lineOption)[0]} onChange={(o) => setRecv({ ...recv, line: o.value })} />
                  </Field>
                ) : null}
                <Field id="qty" label="Quantity"><Textfield id="qty" type="number" placeholder={`All ${(openLines.find((l) => l.no === recv.line)?.open || 0).toLocaleString('en-US')}`} value={recv.qty} onChange={(e) => setRecv({ ...recv, qty: e.target.value })} /></Field>
                <Field id="date" label="Date"><DatePicker id="date" placeholder="Today" value={recv.date} onChange={(d) => setRecv({ ...recv, date: d })} /></Field>
                {problem}
              </Stack>
            </ModalBody>
            <ModalFooter>
              <Button appearance="subtle" onClick={closeModal}>Cancel</Button>
              <Button appearance="primary" isDisabled={isBusy} onClick={async () => { const v = await decide('receive', { lineNo: recv.line, qty: recv.qty === '' ? null : Number(recv.qty), date: recv.date || null }); if (v) { setModal(null); setNotice('Recorded.'); } }}>{busy === 'receive' ? 'Saving…' : 'Mark received'}</Button>
            </ModalFooter>
          </Modal>
        ) : null}
      </ModalTransition>
    </Stack>
  );
}

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
