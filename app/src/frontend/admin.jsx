import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box, Button, DynamicTable, Heading, HorizontalStackBarChart, Inline, Label, Lozenge, Modal, ModalBody, ModalFooter, ModalHeader, ModalTitle, ModalTransition, ProgressBar, ProgressTracker, RadioGroup,
  SectionMessage, Select, Stack, Tab, TabList, TabPanel, Tabs, Textfield, Toggle, xcss,
} from '@forge/react';
import { Text } from './Text.jsx';
import { invoke } from '@forge/bridge';
import { errorText } from './text.js';
import { PROMISE_COLORS } from './status.js';
import { Empty, Loading, LoadError } from './States.jsx';
import { Tour } from './Tour.jsx';
import { SETTINGS_TOUR, SETUP_TOUR } from './tours.jsx';

const card = xcss({ borderColor: 'color.border', borderStyle: 'solid', borderWidth: 'border.width', borderRadius: 'border.radius', padding: 'space.200' });

const choice = xcss({ borderColor: 'color.border', borderStyle: 'solid', borderWidth: 'border.width', borderRadius: 'border.radius', padding: 'space.200', height: '100%' });
const column = xcss({ flexGrow: '1', width: '45%', minWidth: '300px' });
const factLabel = xcss({ minWidth: '180px' });
const tabBody = xcss({ paddingBlockStart: 'space.200', width: '100%' });

const SETUP_STEPS = ['Project', 'Suppliers', 'Orders'];
const setupItems = (at) => SETUP_STEPS.map((label, i) => ({ id: label, label, percentageComplete: i < at ? 100 : 0, status: i < at ? 'visited' : i === at ? 'current' : 'unvisited' }));

/** Shown while a project is being created or reset: the three stages, the bar and the current step. */
function SetupProgress({ step, progress }) {
  return (
    <Stack space="space.150">
      <ProgressTracker items={setupItems(progress < 0.3 ? 0 : progress < 0.35 ? 1 : 2)} spacing="compact" animated={false} label="Setup progress" />
      <ProgressBar value={progress} ariaLabel="Setup progress" />
      <Text color="color.text.subtle">{step}</Text>
    </Stack>
  );
}

/** Runs the sample's supplier and PO steps in short calls, reporting progress. */
async function runSampleSteps(setStep, setProgress) {
  setStep('Adding suppliers…'); setProgress(0.3);
  await invoke('admin.setupSuppliers');
  let from = 0;
  while (from != null) {
    const r = await invoke('admin.setupPOs', { from });
    from = r.next;
    setStep(`Creating purchase orders… ${Math.min(from ?? r.total, r.total)} of ${r.total}`);
    setProgress(0.35 + 0.65 * ((from ?? r.total) / r.total));
  }
}

function Setup({ data, onDone, onTour }) {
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
      await runSampleSteps(setStep, setProgress);
      setStep(null);
      onDone();
    } catch (e) {
      setError(errorText(e));
      setStep(null);
    }
  };

  const desks = (data.desks || []).map((d) => ({ label: `${d.projectName} (${d.projectKey})`, value: d.projectKey }));
  const [desk, setDesk] = useState(null);
  const useProject = async () => {
    setError(null); setStep(`Adding the Delivery follow-up request type to ${desk.value}…`); setProgress(0.5);
    try {
      await invoke('admin.useProject', { key: desk.value, name: desk.label });
      setStep(null);
      onDone();
    } catch (e) {
      setError(errorText(e));
      setStep(null);
    }
  };

  const validKey = (key) => /^[A-Z][A-Z0-9]{1,9}$/.test(key.trim().toUpperCase());
  return (
    <Stack space="space.300">
      <Inline spread="space-between" alignBlock="center" space="space.200">
        <Text>Follow up open purchase orders with suppliers, automatically.</Text>
        <Button appearance="subtle" onClick={onTour}>Take the tour</Button>
      </Inline>
      {error ? <SectionMessage appearance="error" title="Setup stopped"><Text>{error} Try again to continue where it stopped.</Text></SectionMessage> : null}
      {step ? <Box xcss={card}><SetupProgress step={step} progress={progress} /></Box> : (
        <Inline space="space.200" rowSpace="space.200" shouldWrap alignBlock="stretch">
          <Box xcss={column}>
            <Box xcss={choice}>
              <Stack space="space.200">
                <Heading size="small">Connect a service project</Heading>
                <Text color="color.text.subtle">Adds a Delivery follow-up request type and puts you on the service team.</Text>
                <Stack space="space.050">
                  <Label labelFor="desk">Service project</Label>
                  <Select inputId="desk" options={desks} value={desk} onChange={(o) => setDesk(o)} placeholder={desks.length ? 'Choose a project' : 'No service projects found'} />
                </Stack>
                <Inline><Button appearance="primary" isDisabled={!desk} onClick={useProject}>Connect project</Button></Inline>
              </Stack>
            </Box>
          </Box>
          <Box xcss={column}>
            <Box xcss={choice}>
              <Stack space="space.200">
                <Heading size="small">Explore with example orders</Heading>
                <Text color="color.text.subtle">Creates a new service project with 6 suppliers and 14 open orders. Takes about a minute.</Text>
                <Stack space="space.050">
                  <Label labelFor="key">Project key</Label>
                  <Textfield id="key" value={key} onChange={(e) => setKey(e.target.value)} />
                </Stack>
                <Inline space="space.100" alignBlock="center">
                  <Toggle id="mine" isChecked={mine} onChange={() => setMine(!mine)} />
                  <Label labelFor="mine">Send supplier emails to my inbox</Label>
                </Inline>
                {mine ? <Textfield value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" /> : null}
                <Inline><Button onClick={start} isDisabled={!validKey(key)}>Create example project</Button></Inline>
              </Stack>
            </Box>
          </Box>
        </Inline>
      )}
    </Stack>
  );
}

function Fact({ label, children }) {
  return (
    <Inline space="space.100" alignBlock="start">
      <Box xcss={factLabel}><Text color="color.text.subtle">{label}</Text></Box>
      <Box><Text>{children}</Text></Box>
    </Inline>
  );
}

function Settings({ data, reload, onTour }) {
  const st = data.settings;
  const [saving, setSaving] = useState(false);
  const [queued, setQueued] = useState(null);
  const [step, setStep] = useState(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(null);
  const act = async (fn) => {
    setSaving(true); setFailed(null);
    try { await fn(); } catch (e) { setFailed(errorText(e)); } finally { setSaving(false); }
  };
  const save = (patch) => act(async () => { await invoke('admin.saveSettings', patch); await reload(); });
  const runNow = () => act(async () => setQueued((await invoke('admin.runNow')).queued));
  const restart = async () => {
    setConfirming(false); setError(null); setStep('Removing the current requests…'); setProgress(0.1);
    try {
      await invoke('admin.resetSample');
      await runSampleSteps(setStep, setProgress);
      setStep(null);
      await reload();
    } catch (e) {
      setError(errorText(e));
      setStep(null);
    }
  };
  const rows = data.suppliers.map((s) => ({
    key: s.key,
    cells: [
      { key: 'n', content: <Text weight="semibold">{s.name}</Text> },
      { key: 'w', content: <Text>{s.what || s.category}</Text> },
      { key: 'l', content: <Text>{s.lead?.n ? `${Math.round(s.lead.p50)} days (${Math.round(s.lead.p20)}–${Math.round(s.lead.p80)})` : '—'}</Text> },
      { key: 'p', content: <Text>{s.slip?.n ? `${s.slip.n - s.slip.late} of ${s.slip.n}` : '—'}</Text> },
      { key: 'r', content: <Lozenge appearance={s.reliable ? 'success' : 'moved'}>{s.reliable ? 'Keeps promises' : 'Often late'}</Lozenge> },
    ],
  }));
  // The chart draws from the bottom up: this puts the least reliable supplier at the top.
  const promises = data.suppliers.filter((s) => s.slip?.n).sort((a, b) => b.slip.keptRate - a.slip.keptRate)
    .flatMap((s) => [{ supplier: s.name, result: 'Kept', promises: s.slip.n - s.slip.late }, { supplier: s.name, result: 'Late', promises: s.slip.late }]);
  const p = st.policy || {};
  return (
    <Stack space="space.300">
      <Inline spread="space-between" alignBlock="center" space="space.200" rowSpace="space.100" shouldWrap>
        <Inline space="space.100" alignBlock="center">
          <Lozenge appearance="success">Running</Lozenge>
          <Text>{st.projectName || st.projectKey} ({st.projectKey})</Text>
          {queued != null ? <Text color="color.text.subtle">Checking {queued} open POs</Text> : null}
        </Inline>
        <Inline space="space.100">
          <Button appearance="subtle" onClick={onTour}>Take the tour</Button>
          <Button appearance="primary" isDisabled={saving} onClick={runNow}>Run now</Button>
        </Inline>
      </Inline>
      {failed ? <SectionMessage appearance="error" title="That didn't work"><Text>{failed} Try again.</Text></SectionMessage> : null}
      {data.buyerAgent === false ? (
        <SectionMessage appearance="warning" title={`Add ${st.buyer?.name || 'the buyer'} to the service team in ${st.projectKey}`}>
          <Text>In Space settings › Access, give them the Service Desk Team role. Requests then wait for the supplier after each question.</Text>
        </SectionMessage>
      ) : null}

      <Tabs id="arrivals-settings">
        <TabList>
          <Tab>Suppliers</Tab>
          <Tab>Messages</Tab>
          {st.sample ? <Tab>Example data</Tab> : null}
        </TabList>
        <TabPanel>
          <Box xcss={tabBody}>
            {data.suppliers.length ? (
              <Stack space="space.300">
                {promises.length ? (
                  <Stack space="space.100">
                    <Heading size="small">Delivery promises kept</Heading>
                    <HorizontalStackBarChart data={promises} xAccessor="supplier" yAccessor="promises" colorAccessor="result" colorPalette={PROMISE_COLORS} height={300} plotMarginRight="space.300" showBorder={false} hideMenu />
                  </Stack>
                ) : null}
                <DynamicTable head={{ cells: [{ key: 'n', content: 'Supplier' }, { key: 'w', content: 'Supplies' }, { key: 'l', content: 'Order to receipt' }, { key: 'p', content: 'Promises kept' }, { key: 'r', content: 'Record' }] }} rows={rows} />
              </Stack>
            ) : <Empty title="No suppliers yet" text="Suppliers appear here when you import open orders." />}
          </Box>
        </TabPanel>
        <TabPanel>
          <Box xcss={tabBody}>
            <Stack space="space.300">
              <Stack space="space.100">
                <Heading size="small">Send questions as</Heading>
                <RadioGroup name="sendAs" value={st.sendAs} onChange={(e) => save({ sendAs: e.target.value })} options={[
                  { label: st.buyer?.name || 'The buyer', value: 'buyer' },
                  { label: 'Arrivals', value: 'app' },
                ]} />
              </Stack>
              <Inline space="space.100" alignBlock="center">
                <Toggle id="rb" isChecked={st.readBack !== false} onChange={() => save({ readBack: !(st.readBack !== false) })} />
                <Label labelFor="rb">Confirm dates to the supplier after each reply</Label>
              </Inline>
              <Stack space="space.100">
                <Heading size="small">Schedule</Heading>
                <Fact label="Working hours">{st.workHours?.[0] ?? 8}:00–{st.workHours?.[1] ?? 17}:00, {st.timezone}</Fact>
                <Fact label="Email limit">1 per PO per day</Fact>
                <Fact label="Reminder">After {p.nudgeAfter} working days</Fact>
                <Fact label="Hand to buyer">After {p.maxNudges} reminders</Fact>
                <Fact label="Re-check a promise">{p.recheckReliable} working days before ({p.recheckUnreliable} if often late)</Fact>
              </Stack>
            </Stack>
          </Box>
        </TabPanel>
        {st.sample ? (
          <TabPanel>
            <Box xcss={tabBody}>
              <Stack space="space.200">
                <Heading size="small">Reset example data</Heading>
                <Text color="color.text.subtle">Recreates the 14 example orders with dates from today. Their current requests are deleted.</Text>
                {step ? <SetupProgress step={step} progress={progress} /> : <Inline><Button onClick={() => setConfirming(true)}>Reset example data</Button></Inline>}
                {error ? <SectionMessage appearance="error" title="Reset stopped"><Text>{error}</Text></SectionMessage> : null}
              </Stack>
            </Box>
          </TabPanel>
        ) : null}
      </Tabs>

      <ModalTransition>
        {confirming ? (
          <Modal onClose={() => setConfirming(false)} width="small">
            <ModalHeader><ModalTitle>Reset example data?</ModalTitle></ModalHeader>
            <ModalBody><Text>The current example requests are deleted and 14 new ones are created. Your own orders stay. This can't be undone.</Text></ModalBody>
            <ModalFooter>
              <Button appearance="subtle" onClick={() => setConfirming(false)}>Cancel</Button>
              <Button appearance="danger" onClick={restart}>Reset</Button>
            </ModalFooter>
          </Modal>
        ) : null}
      </ModalTransition>
    </Stack>
  );
}

function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [touring, setTouring] = useState(false);
  const load = async (first) => {
    setError(null);
    try {
      const d = await invoke('admin.load');
      setData(d);
      if (first === true && d?.tour) setTouring(true);
    } catch (e) { setError(errorText(e)); }
  };
  useEffect(() => { load(true); }, []);
  if (error) return <LoadError title="Couldn't load the settings" text={error} onRetry={() => load(true)} />;
  if (!data) return <Loading label="Loading settings" />;
  const ready = Boolean(data.settings?.setupDone);
  return (
    <Stack space="space.300">
      {ready ? <Settings data={data} reload={load} onTour={() => setTouring(true)} /> : <Setup data={data} onDone={load} onTour={() => setTouring(true)} />}
      <Tour screen="setup" steps={ready ? SETTINGS_TOUR : SETUP_TOUR} isOpen={touring} onClose={() => setTouring(false)} />
    </Stack>
  );
}

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
