import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box, Button, DynamicTable, Heading, Inline, Label, Lozenge, ProgressBar, RadioGroup, SectionMessage, Spinner, Stack, Text,
  Textfield, Toggle, xcss,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const card = xcss({ borderColor: 'color.border', borderStyle: 'solid', borderWidth: 'border.width', borderRadius: 'border.radius', padding: 'space.200' });

function Setup({ data, onDone }) {
  const [key, setKey] = useState('ARR');
  const [mine, setMine] = useState(false);
  const [email, setEmail] = useState(data.user?.emailAddress || '');
  const [step, setStep] = useState(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);

  const start = async () => {
    setError(null);
    try {
      setStep('Creating the service project and request type…'); setProgress(0.1);
      await invoke('admin.setupProject', { key: key.trim().toUpperCase(), name: 'Supplier deliveries', emailMode: mine ? 'mine' : 'example', ownEmail: mine ? email : null });
      setStep('Adding six suppliers with their real receipt history…'); setProgress(0.3);
      await invoke('admin.setupSuppliers');
      let from = 0;
      while (from != null) {
        const r = await invoke('admin.setupPOs', { from });
        from = r.next;
        setStep(`Creating purchase orders… ${Math.min(from ?? r.total, r.total)} of ${r.total}`);
        setProgress(0.35 + 0.65 * ((from ?? r.total) / r.total));
      }
      setStep(null);
      onDone();
    } catch (e) {
      setError(String(e?.message || e));
      setStep(null);
    }
  };

  return (
    <Stack space="space.300">
      <Text>Arrivals keeps your open purchase orders honest: it asks suppliers for dates, reads their replies, expects what their record says rather than what they promise, and tells you only when a person has to decide.</Text>
      <Box xcss={card}>
        <Stack space="space.200">
          <Heading size="small">Try it with a sample project</Heading>
          <Text>Creates a Jira Service Management project for a paint plant: six suppliers (JSM organizations and customers), 14 open POs in different states, and each supplier's real order-to-receipt history from the BPI Challenge 2019 purchasing log. Takes about a minute.</Text>
          <Stack space="space.050">
            <Label labelFor="key">Project key</Label>
            <Textfield id="key" value={key} onChange={(e) => setKey(e.target.value)} />
          </Stack>
          <Inline space="space.100" alignBlock="center">
            <Toggle id="mine" isChecked={mine} onChange={() => setMine(!mine)} />
            <Label labelFor="mine">Send the sample supplier emails to my inbox (as plus-addresses of my email), so I can reply as the supplier</Label>
          </Inline>
          {mine ? <Textfield value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" /> : <Text size="small" color="color.text.subtle">Otherwise sample contacts use example.com addresses, which receive nothing. You can still feed replies with "Add a reply received elsewhere".</Text>}
          {step ? <Stack space="space.100"><Text>{step}</Text><ProgressBar value={progress} /></Stack> : <Inline><Button appearance="primary" onClick={start} isDisabled={!/^[A-Z][A-Z0-9]{1,9}$/.test(key.trim().toUpperCase())}>Set up sample project</Button></Inline>}
          {error ? <SectionMessage appearance="error" title="Setup stopped"><Text>{error}</Text><Text>Running it again continues where it stopped.</Text></SectionMessage> : null}
        </Stack>
      </Box>
    </Stack>
  );
}

function Settings({ data, reload }) {
  const st = data.settings;
  const [saving, setSaving] = useState(false);
  const [queued, setQueued] = useState(null);
  const save = async (patch) => { setSaving(true); await invoke('admin.saveSettings', patch); await reload(); setSaving(false); };
  const rows = data.suppliers.map((s) => ({
    key: s.key,
    cells: [
      { key: 'n', content: <Text weight="semibold">{s.name}</Text> },
      { key: 'w', content: <Text>{s.what || s.category}</Text> },
      { key: 'l', content: <Text>{s.lead?.n ? `${Math.round(s.lead.p50)} days (${Math.round(s.lead.p20)}–${Math.round(s.lead.p80)}), ${s.lead.n} orders` : '—'}</Text> },
      { key: 'p', content: <Text>{s.slip?.n ? `${s.slip.n - s.slip.late} of ${s.slip.n} kept` : 'none yet'}</Text> },
      { key: 'r', content: <Lozenge appearance={s.reliable ? 'success' : 'moved'}>{s.reliable ? 'Keeps promises' : 'Often late'}</Lozenge> },
      { key: 's', content: <Text size="small" color="color.text.subtle">{s.bpiVendor ? `Real history: BPI 2019 ${s.bpiVendor}` : 'Learned from receipts'}{s.sample ? '; promises: sample' : ''}</Text> },
    ],
  }));
  return (
    <Stack space="space.300">
      <SectionMessage appearance="success" title={`Arrivals is running on ${st.projectKey}`}>
        <Text>Open the project's queues and choose Arrivals in the Apps section. Requests that need a decision are assigned to {st.buyer?.name}.</Text>
      </SectionMessage>
      <Box xcss={card}>
        <Stack space="space.200">
          <Heading size="small">How Arrivals writes to suppliers</Heading>
          <RadioGroup name="sendAs" value={st.sendAs} onChange={(e) => save({ sendAs: e.target.value })} options={[
            { label: `As ${st.buyer?.name || 'the buyer'}, with a line saying Arrivals sent it (suppliers answer their buyer)`, value: 'buyer' },
            { label: 'As the Arrivals app', value: 'app' },
          ]} />
          <Inline space="space.100" alignBlock="center">
            <Toggle id="rb" isChecked={st.readBack !== false} onChange={() => save({ readBack: !(st.readBack !== false) })} />
            <Label labelFor="rb">After each reply, confirm the dates back to the supplier in writing</Label>
          </Inline>
          <Text size="small" color="color.text.subtle">Working days only, {st.workHours?.[0] ?? 8}:00–{st.workHours?.[1] ?? 17}:00 {st.timezone}. At most one email per PO per day. Reminders after {st.policy?.nudgeAfter} working days; the buyer is told after {st.policy?.maxNudges} reminders. Re-checks {st.policy?.recheckReliable} working days before the promised date ({st.policy?.recheckUnreliable} for suppliers who are often late).</Text>
          <Inline space="space.100">
            <Button isDisabled={saving} onClick={async () => setQueued((await invoke('admin.runNow')).queued)}>Run Arrivals now</Button>
            {queued != null ? <Text>Queued {queued} open POs.</Text> : null}
          </Inline>
        </Stack>
      </Box>
      <Stack space="space.100">
        <Heading size="small">Suppliers</Heading>
        <DynamicTable head={{ cells: [{ key: 'n', content: 'Supplier' }, { key: 'w', content: 'Supplies' }, { key: 'l', content: 'Usual order to receipt' }, { key: 'p', content: 'Promises' }, { key: 'r', content: 'Record' }, { key: 's', content: 'Data' }] }} rows={rows} />
      </Stack>
      <Text size="small" color="color.text.subtle">Replies read today: {data.usage.calls} ({data.usage.input + data.usage.output} tokens). Arrivals uses Forge LLM (Claude Sonnet) only to read supplier replies; every email it sends is a fixed template.</Text>
    </Stack>
  );
}

function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const load = async () => {
    try { setData(await invoke('admin.load')); } catch (e) { setError(String(e?.message || e)); }
  };
  useEffect(() => { load(); }, []);
  if (error) return <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage>;
  if (!data) return <Spinner label="Loading" />;
  return (
    <Stack space="space.300">
      <Heading size="large">Arrivals setup</Heading>
      {data.settings?.setupDone ? <Settings data={data} reload={load} /> : <Setup data={data} onDone={load} />}
    </Stack>
  );
}

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
