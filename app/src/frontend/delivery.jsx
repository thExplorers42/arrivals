import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box, Button, ButtonGroup, DatePicker, Heading, Inline, Label, Lozenge, Modal, ModalBody, ModalFooter, ModalHeader,
  ModalTitle, ModalTransition, SectionMessage, Select, Spinner, Stack, Text, TextArea, Textfield, xcss,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const card = xcss({ borderColor: 'color.border', borderStyle: 'solid', borderWidth: 'border.width', borderRadius: 'border.radius', padding: 'space.150' });
const needsYouCard = xcss({ backgroundColor: 'color.background.discovery', borderRadius: 'border.radius', padding: 'space.150' });
const quoteBox = xcss({ borderLeftColor: 'color.border.bold', borderLeftStyle: 'solid', borderLeftWidth: 'border.width.outline', paddingLeft: 'space.100' });

const HOW = [
  { label: 'Phone call', value: 'phone' },
  { label: 'Email to me', value: 'email' },
  { label: 'Text message', value: 'text' },
  { label: 'In person', value: 'meeting' },
];

function Row({ label, children }) {
  return (
    <Inline space="space.100" alignBlock="start">
      <Box xcss={xcss({ width: '72px', flexShrink: 0 })}><Text color="color.text.subtle" size="small">{label}</Text></Box>
      <Box xcss={xcss({ flexGrow: 1 })}>{children}</Box>
    </Inline>
  );
}

function LineBlock({ line, multi }) {
  return (
    <Box xcss={card}>
      <Stack space="space.075">
        <Inline spread="space-between" alignBlock="start">
          <Text weight="semibold">{multi ? `Line ${line.no} · ` : ''}{line.qty} {line.description}</Text>
          <Lozenge appearance={line.risk.type}>{line.risk.label}</Lozenge>
        </Inline>
        <Row label="Needed"><Text>{line.need}{line.neededFor ? ` · ${line.neededFor}` : ''}</Text></Row>
        <Row label="Promised"><Text>{line.promised}</Text></Row>
        <Row label="Expected"><Text weight="semibold">{line.expected}{line.range ? ` (${line.range})` : ''}</Text></Row>
        {line.received ? <Row label="Received"><Text>{line.received}</Text></Row> : null}
        {line.quotes.map((q, i) => (
          <Box key={i} xcss={quoteBox}>
            <Text size="small">“{q.text}”{q.by ? ` — ${q.by}` : ''}{q.how && q.how !== 'email' ? `, by ${q.how}` : ''}{q.day ? `, ${q.day}` : ''}</Text>
          </Box>
        ))}
        {line.why.map((w, i) => <Text key={i} size="small" color="color.text.subtle">{w}</Text>)}
        {line.slips > 1 ? <Text size="small" color="color.text.warning">This date has moved {line.slips} times.</Text> : null}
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
    setBusy(label); setError(null);
    try {
      const v = await fn();
      if (v) setView(v);
      return v;
    } catch (e) {
      setError(String(e?.message || e).replace(/^Error: /, ''));
      return null;
    } finally {
      setBusy(null);
    }
  };

  useEffect(() => { run('load', () => invoke('panel.load')); }, []);

  if (!view) return error ? <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage> : <Spinner label="Loading delivery dates" />;
  if (!view.tracked) return <Text color="color.text.subtle">Arrivals is not tracking this request.</Text>;

  const multi = view.lines.length > 1;
  const decide = (decision, extra = {}) => run(decision, () => invoke('panel.decide', { decision, ...extra }));
  const openExpedite = async () => {
    setText(''); setModal('expedite');
    try {
      const d = await invoke('panel.expediteDraft', { lineNo: view.actions.expediteLine });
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
      setNotice(r?.needsHuman ? `Recorded. It needs you: ${r.reasons?.[0] || 'please review'}.` : r?.changes?.length ? `Recorded: ${r.changes.map((c) => `line ${c.no}: ${c.text}`).join('; ')}.` : 'Recorded. No new dates in that reply.');
    }
  };
  const a = view.actions;
  const primary = {
    askNow: <Button appearance="primary" isDisabled={Boolean(busy)} onClick={() => run('askNow', () => invoke('panel.askNow'))}>{busy === 'askNow' ? 'Asking…' : 'Ask now'}</Button>,
    expedite: <Button appearance="primary" isDisabled={Boolean(busy)} onClick={openExpedite}>Ask to expedite</Button>,
    handle: <Button appearance="primary" isDisabled={Boolean(busy)} onClick={() => decide('handle')}>I'll handle it</Button>,
    handBack: <Button appearance="primary" isDisabled={Boolean(busy)} onClick={() => decide('handBack')}>Hand back to Arrivals</Button>,
  }[a.primary];

  return (
    <Stack space="space.200">
      <Stack space="space.050">
        <Inline spread="space-between" alignBlock="center">
          <Heading size="small">{view.headline}</Heading>
          <Lozenge appearance={view.lozenge.type} isBold>{view.lozenge.label}</Lozenge>
        </Inline>
        <Text color="color.text.subtle">{view.summary}</Text>
      </Stack>

      {error ? <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage> : null}
      {notice ? <SectionMessage appearance="success"><Text>{notice}</Text></SectionMessage> : null}

      <Box xcss={view.handler.who === 'you' && view.lozenge.label === 'Needs you' ? needsYouCard : card}>
        <Stack space="space.100">
          <Text weight="semibold">{view.handler.label}</Text>
          {view.handler.text ? <Text>{view.handler.text}</Text> : null}
          {view.handler.next ? <Text size="small" color="color.text.subtle">{view.handler.next}</Text> : null}
          <ButtonGroup>
            {primary}
            {a.accept && a.primary !== 'accept' ? <Button isDisabled={Boolean(busy)} onClick={() => decide('accept')}>Accept the new date</Button> : null}
            {a.handle && a.primary !== 'handle' && view.lozenge.label === 'Needs you' ? <Button appearance="subtle" isDisabled={Boolean(busy)} onClick={() => decide('handle')}>I'll handle it</Button> : null}
            {a.handBack && a.primary !== 'handBack' ? <Button appearance="subtle" isDisabled={Boolean(busy)} onClick={() => decide('handBack')}>Hand back</Button> : null}
          </ButtonGroup>
        </Stack>
      </Box>

      <Stack space="space.100">
        {view.lines.map((l) => <LineBlock key={l.no} line={l} multi={multi} />)}
      </Stack>

      <ButtonGroup>
        <Button onClick={() => { setText(''); setModal('elsewhere'); }}>Add a reply received elsewhere</Button>
        <Button appearance="subtle" onClick={() => { setRecv({ line: view.lines.find((l) => l.open > 0)?.no || view.lines[0].no, qty: '', date: '' }); setModal('receive'); }}>Mark received</Button>
      </ButtonGroup>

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
              {e.canUndo ? <Button appearance="subtle" spacing="compact" isDisabled={Boolean(busy)} onClick={() => decide('undo', { text: e.id })}>Undo</Button> : null}
            </Inline>
          ))}
        </Stack>
      ) : null}

      {view.lastReading ? (
        <Text size="small" color="color.text.subtle">Last reply read {view.lastReading.day} in {(view.lastReading.ms / 1000).toFixed(1)} s by {view.lastReading.model}. Every date shown quotes the supplier; anything Arrivals couldn't verify went to the buyer.</Text>
      ) : null}

      <ModalTransition>
        {modal === 'elsewhere' ? (
          <Modal onClose={() => setModal(null)}>
            <ModalHeader><ModalTitle>Add a reply received elsewhere</ModalTitle></ModalHeader>
            <ModalBody>
              <Stack space="space.150">
                <Text>Paste or type what {view.contactName || 'the supplier'} said. Arrivals reads it like an emailed reply{view.sendAs ? ' and confirms it in writing to the supplier' : ''}.</Text>
                <Label labelFor="how">How did they tell you?</Label>
                <Select inputId="how" options={HOW} value={how} onChange={(o) => setHow(o)} />
                <Label labelFor="said">What they said</Label>
                <TextArea id="said" value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Tom called: 2,000 tins ship Friday, the rest the week after" />
              </Stack>
            </ModalBody>
            <ModalFooter>
              <Button appearance="subtle" onClick={() => setModal(null)}>Cancel</Button>
              <Button appearance="primary" isDisabled={!String(text || '').trim() || Boolean(busy)} onClick={submitElsewhere}>{busy === 'elsewhere' ? 'Reading…' : 'Record'}</Button>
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
              <Button appearance="primary" isDisabled={!String(text || '').trim() || Boolean(busy)} onClick={async () => { const v = await decide('expedite', { text }); if (v) { setModal(null); setNotice('Sent. You are handling this PO now.'); } }}>Send</Button>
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
                <Label labelFor="qty">Quantity received (leave empty for all)</Label>
                <Textfield id="qty" type="number" value={recv.qty} onChange={(e) => setRecv({ ...recv, qty: e.target.value })} />
                <Label labelFor="date">Received on</Label>
                <DatePicker id="date" value={recv.date} onChange={(d) => setRecv({ ...recv, date: d })} />
                <Text size="small" color="color.text.subtle">Each receipt teaches Arrivals how this supplier keeps promises.</Text>
              </Stack>
            </ModalBody>
            <ModalFooter>
              <Button appearance="subtle" onClick={() => setModal(null)}>Cancel</Button>
              <Button appearance="primary" isDisabled={Boolean(busy)} onClick={async () => { const v = await decide('receive', { lineNo: recv.line, qty: recv.qty === '' ? null : Number(recv.qty), date: recv.date || null }); if (v) setModal(null); }}>Mark received</Button>
            </ModalFooter>
          </Modal>
        ) : null}
      </ModalTransition>
    </Stack>
  );
}

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
