// The tour's steps, per screen: a benefit-led title, a small picture made of the screen's own parts, at most two lines.
import React from 'react';
import { Button, Inline, Lozenge, ProgressBar, ProgressTracker, Stack, Text } from '@forge/react';

const stage = (at) => ['Ask', 'Reply', 'Date', 'Delivery'].map((label, i) => ({
  id: label, label, percentageComplete: i < at ? 100 : 0, status: i < at ? 'visited' : i === at ? 'current' : 'unvisited',
}));
const Row = ({ children }) => <Inline space="space.100" alignInline="center" alignBlock="center" rowSpace="space.100" shouldWrap>{children}</Inline>;
const statuses = <Row><Lozenge appearance="new">Needs you</Lozenge><Lozenge appearance="removed">Late</Lozenge><Lozenge appearance="moved">At risk</Lozenge><Lozenge appearance="success">On track</Lozenge></Row>;
const dates = (
  <Stack space="space.100">
    <Inline spread="space-between"><Text>Needed</Text><Text weight="semibold">Mon</Text></Inline>
    <Inline spread="space-between"><Text>Promised</Text><Text weight="semibold">Tue</Text></Inline>
    <Inline spread="space-between" alignBlock="center"><Text>Expected</Text><Inline space="space.100" alignBlock="center"><Lozenge appearance="removed">Late</Lozenge><Text weight="semibold">Fri</Text></Inline></Inline>
  </Stack>
);
const picture = (label) => <Row><Button appearance="primary">{label}</Button></Row>;

export const LIST_TOUR = [
  { title: 'See what needs you', picture: statuses, text: 'Each count is live. Select one to filter the table to those orders.' },
  { title: 'Spot late deliveries', picture: dates, text: 'On the timeline, a dot right of the dashed line arrives late. Expected dates follow each supplier\'s record, not only their promise.' },
  { title: 'Open an order to act', picture: picture('Ask to expedite'), text: 'Select a row to open its request. Ask to expedite, accept the new date or hand it back.' },
  { title: 'Bring in your orders', picture: picture('Import orders'), text: 'Import the open-PO report from your ERP. Arrivals then asks each supplier for dates.' },
];

export const PANEL_TOUR = [
  { title: 'Know if it arrives in time', picture: dates, text: 'The timeline compares the date you need with the date to expect, based on this supplier\'s record.' },
  { title: 'Follow-up runs for you', picture: <ProgressTracker items={stage(1)} spacing="compact" animated={false} label="Follow-up progress" />, text: 'Arrivals asks for dates, sends reminders and reads each reply. The steps show where this order stands.' },
  { title: 'Decide when it matters', picture: picture('Ask to expedite'), text: 'When a date slips, the order comes to you with the supplier\'s words and the next step.' },
  { title: 'Add what you hear', picture: picture('Add supplier update'), text: 'Got a call or a text? Type what the supplier said and the dates update.' },
];

export const SETUP_TOUR = [
  { title: 'Stop chasing suppliers', picture: <ProgressTracker items={stage(1)} spacing="compact" animated={false} label="Follow-up progress" />, text: 'Arrivals asks suppliers for delivery dates, reminds them and reads their replies.' },
  { title: 'Connect a project', picture: picture('Connect project'), text: 'Choose the service project where suppliers get and answer requests.' },
  { title: 'Import your orders', picture: picture('Import orders'), text: 'Then open Arrivals in that project\'s sidebar and import your open-PO report.' },
];

export const SETTINGS_TOUR = [
  { title: 'Know who keeps their word', picture: <Stack space="space.100"><Text>7 of 10 promises kept</Text><ProgressBar value={0.7} ariaLabel="Example" /></Stack>, text: 'Every delivery adds to a supplier\'s record. Expected dates use it.' },
  { title: 'Choose how messages go out', picture: <Row><Lozenge>Sender</Lozenge><Lozenge>Confirmations</Lozenge><Lozenge>Schedule</Lozenge></Row>, text: 'Under Messages, pick the sender and whether dates are confirmed in writing.' },
  { title: 'Check for changes any time', picture: picture('Run now'), text: 'Arrivals runs every working hour. Run now starts a check at once.' },
];
