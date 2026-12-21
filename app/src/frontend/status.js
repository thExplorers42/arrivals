// One set of status colours for every chart and the timeline (app/static/timeline/timeline.css has the same values).
// Late, at risk and on track stay apart for red-green colour blindness; each always appears with its word.
export const STATUS_COLORS = [
  { key: 'Late', value: '#C9372C' },
  { key: 'At risk', value: '#CF9F02' },
  { key: 'On track', value: '#22A06B' },
  { key: 'No date', value: '#8C8F97' },
];
export const PROMISE_COLORS = [
  { key: 'Kept', value: '#22A06B' },
  { key: 'Late', value: '#C9372C' },
];
