import React from 'react';
import { Text as UiText } from '@forge/react';

/**
 * UI Kit's Text as a span. As a paragraph (its default), Jira's own page styles add a top margin to every Text that
 * follows another one, which pushes rows out of line and doubles the gaps a Stack already sets.
 */
export const Text = (props) => <UiText as="span" {...props} />;
