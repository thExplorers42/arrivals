import React, { useEffect, useState } from 'react';
import {
  Box, Button, Inline, Modal, ModalBody, ModalFooter, ModalHeader, ModalTitle, ModalTransition, Stack, xcss,
} from '@forge/react';
import { Text } from './Text.jsx';
import { invoke } from '@forge/bridge';

const picture = xcss({ backgroundColor: 'color.background.neutral', borderRadius: 'border.radius', padding: 'space.300', width: '100%' });
const dot = { width: '8px', height: '8px', borderRadius: '4px' };
const dotOn = xcss({ ...dot, backgroundColor: 'color.background.brand.bold' });
const dotOff = xcss({ ...dot, backgroundColor: 'color.background.neutral.bold', opacity: 0.3 });

/**
 * A short guided tour of one screen. The screen opens it on a person's first visit (its load call says so) and from
 * "Take the tour". Finishing or skipping it, at any step, remembers it for that person.
 */
export function Tour({ screen, steps, isOpen, onClose }) {
  const [at, setAt] = useState(0);
  useEffect(() => { if (isOpen) setAt(0); }, [isOpen]);
  const close = () => {
    onClose();
    invoke('tour.seen', { screen }).catch(() => {});
  };
  const step = steps[at] || steps[0];
  const last = at >= steps.length - 1;
  return (
    <ModalTransition>
      {isOpen ? (
        <Modal onClose={close} width="small">
          <ModalHeader><ModalTitle>{step.title}</ModalTitle></ModalHeader>
          <ModalBody>
            <Stack space="space.200">
              <Box xcss={picture}>{step.picture}</Box>
              <Text>{step.text}</Text>
              <Inline space="space.075" alignInline="center">
                {steps.map((s, i) => <Box key={s.title} xcss={i === at ? dotOn : dotOff} />)}
              </Inline>
            </Stack>
          </ModalBody>
          <ModalFooter>
            {last ? null : <Button appearance="subtle" onClick={close}>Skip</Button>}
            {at > 0 ? <Button onClick={() => setAt(at - 1)}>Back</Button> : null}
            <Button appearance="primary" onClick={last ? close : () => setAt(at + 1)}>{last ? 'Done' : 'Next'}</Button>
          </ModalFooter>
        </Modal>
      ) : null}
    </ModalTransition>
  );
}
