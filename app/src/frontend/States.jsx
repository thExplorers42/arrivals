import React from 'react';
import { Box, Button, Heading, Inline, SectionMessage, Spinner, Stack, xcss } from '@forge/react';
import { Text } from './Text.jsx';

const room = xcss({ paddingBlock: 'space.400', width: '100%' });

/** The same loading state on every screen: a spinner with what is loading under it. */
export const Loading = ({ label }) => (
  <Box xcss={room}>
    <Stack space="space.150" alignInline="center">
      <Spinner size="medium" label={label} />
      <Text color="color.text.subtle">{label}</Text>
    </Stack>
  </Box>
);

/** The same empty state on every screen: what is missing, what to do about it, and the button for it if there is one. */
export const Empty = ({ title, text, action = null }) => (
  <Box xcss={room}>
    <Stack space="space.200" alignInline="center">
      <Stack space="space.100" alignInline="center">
        <Heading size="small">{title}</Heading>
        <Text color="color.text.subtle" align="center">{text}</Text>
      </Stack>
      {action}
    </Stack>
  </Box>
);

/** The same load failure on every screen: what failed, why, and a way to try again. */
export const LoadError = ({ title, text, onRetry }) => (
  <Stack space="space.150">
    <SectionMessage appearance="error" title={title}><Text>{text}</Text></SectionMessage>
    <Inline><Button onClick={onRetry}>Try again</Button></Inline>
  </Stack>
);
