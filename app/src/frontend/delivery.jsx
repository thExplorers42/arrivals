import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box, Button, DatePicker, Heading, Inline, Label, Lozenge, Modal, ModalBody, ModalFooter, ModalHeader,
  ModalTitle, ModalTransition, SectionMessage, Select, Spinner, Stack, Strong, Text, TextArea, Textfield, xcss,
} from '@forge/react';
import { invoke } from '@forge/bridge';
import { errorText } from './text.js';

// The Arrivals panel sits in the request's narrow right-hand column (about 320 px), so everything
// stacks: no side-by-side label columns, short lozenges, one primary button at most.
const card = xcss({ borderColor: 'color.border', borderStyle: 'solid', borderWidth: 'border.width', borderRadius: 'border.radius', padding: 'space.150' });
const needsYouCard = xcss({ backgroundColor: 'color.background.discovery', borderRadius: 'border.radius', padding: 'space.150' });
const quoteBox = xcss({ borderLeftColor: 'color.border.bold', borderLeftStyle: 'solid', borderLeftWidth: 'border.width.outline', paddingLeft: 'space.100' });

const HOW = [
  { label: 'Phone call', value: 'phone' },
  { label: 'Email to me', value: 'email' },
  { label: 'Text or chat message', value: 'text' },
  { label: 'In person', value: 'meeting' },
];

const MODEL_NAMES = { 'claude-sonnet-5-5': 'Claude Sonnet 5.5', 'claude-haiku-5-5': 'Claude Haiku 5.5' };

function Quote({ q }) {
  const by = [q.by, q.how && q.how !== 'email' ? `by ${q.how}` : null, q.day].filter(Boolean).join(', ');
  return (
    <Box xcss={quoteBox}>
      <Text size="small">“{q.text}”{by ? ` — ${by}` : ''}</Text>
    </Box>
  );
}

function LineBlock({ line, multi }) {
  return (
    <Box xcss={card}>
      <Stack space="space.075">
        <Inline spread="space-between" alignBlock="center" space="space.100">
          <Text weight="semibold">{multi ? `Line ${line.no} · ` : ''}{line.qty}</Text>
          <Lozenge appearance={line.risk.type}>{line.risk.label}</Lozenge>
        </Inline>
        <Text>{line.description}</Text>
        <Text>Needed: <Strong>{line.need}</Strong>{line.neededFor ? ` for ${line.neededFor}` : ''}</Text>
        {line.state === 'received' ? null : <Text>Promised: <Strong>{line.promised}</Strong></Text>}
        {line.state === 'received' ? null : <Text>Expected: <Strong>{line.expected}</Strong>{line.upTo ? `, up to ${line.upTo}` : ''}</Text>}
        {line.received ? <Text>{line.received}</Text> : null}
        {line.quotes.map((q, i) => <Quote key={i} q={q} />)}
        {line.why.map((w, i) => <Text key={i} size="small" color="color.text.subtle">{w}</Text>)}
        {line.slips > 1 ? <Text size="small" color="color.text.warning">The supplier has moved this date {line.slips} times.</Text> : null}
      </Stack>
    </Box>
  );
}

function App() {
  const [view, setView] = useState(null);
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

  useEffect(() => { run('load', () => invoke('panel.load')); }, []);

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
      setNotice(r?.needsHuman ? `Recorded. It needs you: ${r.reasons?.[0] || 'please review'}.` : r?.changes?.length ? `Recorded: ${r.changes.map((c) => `line ${c.no}: ${c.text}`).join('; ')}.` : 'Recorded. There were no new dates in it.');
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

      <Stack space="space.100">
        {view.lines.map((l) => <LineBlock key={l.no} line={l} multi={multi} />)}
        {view.why?.length ? view.why.map((w, i) => <Text key={i} size="small" color="color.text.subtle">{w}</Text>) : null}
      </Stack>

      <Inline space="space.100" rowSpace="space.100" shouldWrap>
        <Button onClick={() => { setText(''); setModal('elsewhere'); }}>Add supplier update</Button>
        {view.lines.some((l) => l.open > 0) ? (
          <Button appearance="subtle" onClick={() => { setRecv({ line: view.lines.find((l) => l.open > 0)?.no || view.lines[0].no, qty: '', date: '' }); setModal('receive'); }}>Mark received</Button>
        ) : null}
      </Inline>

      {view.supplier ? (
        <Stack space="space.050">
          <Text weight="semibold">{view.supplierName}{view.contactName ? ` · ${view.contactName}` : ''}</Text>
          <Text size="small">{view.supplier.kept}.</Text>
          {view.supplier.usual ? <Text size="small">{view.supplier.usual}.</Text> : null}
          {view.bpi ? <Text size="small" color="color.text.subtle">Order history: real receipts of {view.bpi.vendor} (BPI Challenge 2019, {view.bpi.category}).{view.sample ? ' Promise record: sample data.' : ''}</Text> : null}
        </Stack>
      ) : null}

      {view.log.length ? (
        <Stack space="space.050">
          <Text weight="semibold">Activity</Text>
          {view.log.map((e) => (
            <Inline key={e.id} space="space.100" spread="space-between" alignBlock="start">
              <Text size="small" color={e.undone ? 'color.text.disabled' : 'color.text'}>{e.day ? `${e.day} · ` : ''}{e.by}: {e.text}{e.undone ? ' (undone)' : ''}</Text>
              {e.canUndo ? <Button appearance="subtle" spacing="compact" isDisabled={isBusy} onClick={() => decide('undo', { text: e.id })}>Undo</Button> : null}
            </Inline>
          ))}
        </Stack>
      ) : null}

      {view.lastReading ? (
        <Text size="small" color="color.text.subtle">Last reply read {view.lastReading.day} by {MODEL_NAMES[view.lastReading.model] || view.lastReading.model} in {(view.lastReading.ms / 1000).toFixed(1)} s. Every date quotes the supplier; anything Arrivals couldn't check went to the buyer.</Text>
      ) : null}

      <ModalTransition>
        {modal === 'elsewhere' ? (
          <Modal onClose={() => setModal(null)}>
            <ModalHeader><ModalTitle>Add supplier update</ModalTitle></ModalHeader>
            <ModalBody>
              <Stack space="space.150">
                <Text>Type or paste what {view.contactName || 'the supplier'} told you. Arrivals reads it like an emailed reply{view.sendAs ? ' and confirms it to the supplier in writing' : ''}.</Text>
                <Label labelFor="how">How did they tell you?</Label>
                <Select inputId="how" options={HOW} value={how} onChange={(o) => setHow(o)} />
                <Label labelFor="said">What they said</Label>
                <TextArea id="said" value={text} onChange={(e) => setText(e.target.value)} placeholder="Tom called: 2,000 tins ship Friday, the rest the week after" />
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
                <Text>This goes to {view.contactName || 'the supplier'} from you, in the request thread. Edit anything. Arrivals then leaves this PO to you and keeps recording what they reply.</Text>
                <TextArea value={text} onChange={(e) => setText(e.target.value)} />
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
                <Label labelFor="qty">Quantity received (leave empty for all of it)</Label>
                <Textfield id="qty" type="number" value={recv.qty} onChange={(e) => setRecv({ ...recv, qty: e.target.value })} />
                <Label labelFor="date">Received on (leave empty for today)</Label>
                <DatePicker id="date" value={recv.date} onChange={(d) => setRecv({ ...recv, date: d })} />
                <Text size="small" color="color.text.subtle">Each receipt teaches Arrivals how this supplier keeps promises.</Text>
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
