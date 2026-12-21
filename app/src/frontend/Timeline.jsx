import React, { useEffect, useRef } from 'react';
import { Frame } from '@forge/react';
import { events } from '@forge/bridge';

/**
 * The delivery timeline (app/src/frame/timeline.js) inside a UI Kit screen. The frame says when it's ready,
 * then gets the data; it gets it again whenever the data changes. One per screen.
 */
export function DeliveryTimeline({ data, onOpen }) {
  const latest = useRef({ data, onOpen });
  latest.current = { data, onOpen };
  useEffect(() => {
    const send = () => events.emit('arrivals.timeline.data', latest.current.data);
    const subs = [
      events.on('arrivals.timeline.ready', send),
      events.on('arrivals.timeline.open', (e) => { if (/^[A-Z][A-Z0-9_]*-\d+$/.test(e?.key || '')) latest.current.onOpen?.(e.key); }),
    ];
    return () => { for (const s of subs) Promise.resolve(s).then((x) => x?.unsubscribe?.()).catch(() => {}); };
  }, []);
  useEffect(() => { Promise.resolve(events.emit('arrivals.timeline.data', data)).catch(() => {}); }, [data]);
  return <Frame resource="timeline" />;
}
