// Adapted from the machine-change-log and robotaxi-reports preview tools (same author); adds ButtonGroup,
// DatePicker, ProgressBar and RadioGroup for Arrivals' screens.
// Draws a UI Kit component tree (the forgeDoc the app's screens send to the host, saved by
// scripts/render-ui.mjs) with the Atlaskit components UI Kit is built on, so a screen can be looked
// at without the Atlassian host. An approximation: the real host adds its own frame and fonts.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { Box, Stack, Inline, Text, Pressable, xcss } from '@atlaskit/primitives';
import Heading from '@atlaskit/heading';
import Button from '@atlaskit/button';
import LoadingButton from '@atlaskit/button/loading-button';
import DynamicTable from '@atlaskit/dynamic-table';
import EmptyState from '@atlaskit/empty-state';
import { Label, HelperMessage } from '@atlaskit/form';
import Link from '@atlaskit/link';
import Lozenge from '@atlaskit/lozenge';
import Modal, { ModalBody, ModalFooter, ModalHeader, ModalTitle, ModalTransition } from '@atlaskit/modal-dialog';
import SectionMessage from '@atlaskit/section-message';
import Spinner from '@atlaskit/spinner';
import TextArea from '@atlaskit/textarea';
import Textfield from '@atlaskit/textfield';
import Toggle from '@atlaskit/toggle';
import Avatar from '@atlaskit/avatar';
import Tabs, { Tab, TabList, TabPanel } from '@atlaskit/tabs';
import Badge from '@atlaskit/badge';
import { Code, CodeBlock } from '@atlaskit/code';
import Select from '@atlaskit/select';
import ButtonGroup from '@atlaskit/button/button-group';
import { DatePicker } from '@atlaskit/datetime-picker';
import ProgressBar from '@atlaskit/progress-bar';
import { RadioGroup } from '@atlaskit/radio';
import light from '@atlaskit/tokens/dist/esm/artifacts/themes/atlassian-light.js';
import spacing from '@atlaskit/tokens/dist/esm/artifacts/themes/atlassian-spacing.js';
import typography from '@atlaskit/tokens/dist/esm/artifacts/themes/atlassian-typography.js';
import shape from '@atlaskit/tokens/dist/esm/artifacts/themes/atlassian-shape.js';

const style = document.createElement('style');
style.textContent = [light, spacing, typography, shape].join('\n') + `
  body { margin: 0; font-family: var(--ds-font-family-body, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif); font: var(--ds-font-body); color: var(--ds-text); background: var(--ds-surface); }
  ul.ak-list, ol.ak-list { margin: 0; padding-inline-start: 24px; }
  ul.ak-list li + li, ol.ak-list li + li { margin-top: 4px; }
`;
document.head.appendChild(style);

const noop = () => {};

// Stand-ins: UI Kit draws ProgressTracker and the charts with packages that aren't public, so these only show the
// layout and the numbers. The delivery timeline is the app's real component, loaded in an iframe-free div.
function Tracker({ items }) {
  return (
    <div style={{ display: 'flex', width: '100%', padding: '4px 0' }}>
      {items.map((i) => (
        <div key={i.id} style={{ flex: 1, textAlign: 'center', fontSize: 12, color: i.status === 'current' ? 'var(--ds-text-selected)' : i.status === 'visited' ? 'var(--ds-text)' : 'var(--ds-text-subtlest)', fontWeight: i.status === 'current' ? 600 : 400 }}>
          <div style={{ height: 8, margin: '0 1px 4px', borderRadius: 4, background: i.status === 'unvisited' ? 'var(--ds-background-neutral)' : 'var(--ds-background-brand-bold)' }} />{i.label}
        </div>
      ))}
    </div>
  );
}
function ChartStandIn({ p, horizontal }) {
  const groups = [...new Set(p.data.map((d) => d[p.xAccessor]))];
  const color = Object.fromEntries((p.colorPalette || []).map((c) => [c.key, c.value]));
  const max = Math.max(...groups.map((g) => p.data.filter((d) => d[p.xAccessor] === g).reduce((a, d) => a + d[p.yAccessor], 0)));
  return (
    <div style={{ height: p.height, display: 'flex', flexDirection: horizontal ? 'column' : 'row', gap: 10, alignItems: 'stretch', fontSize: 12, color: 'var(--ds-text-subtle)' }}>
      {groups.map((g) => (
        <div key={g} style={{ flex: 1, display: 'flex', flexDirection: horizontal ? 'row' : 'column-reverse', gap: 2, alignItems: 'center' }}>
          <span style={horizontal ? { width: 130 } : {}}>{g}</span>
          {p.data.filter((d) => d[p.xAccessor] === g && d[p.yAccessor]).map((d) => {
            const v = `${(d[p.yAccessor] / max) * 80}%`;
            return <div key={d[p.colorAccessor]} style={{ background: color[d[p.colorAccessor]], borderRadius: 3, [horizontal ? 'width' : 'height']: v, [horizontal ? 'height' : 'width']: 20 }} />;
          })}
        </div>
      ))}
    </div>
  );
}

const pick = (p, keys) => Object.fromEntries(keys.filter((k) => p[k] !== undefined).map((k) => [k, p[k]]));

function textOf(node) {
  if (!node) return '';
  if (node.type === 'String') return node.props.text;
  return (node.children || []).map(textOf).join('');
}

function FileCard({ fileName }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', border: '1px solid var(--ds-border)', borderRadius: 6, background: 'var(--ds-surface)' }}>
      <div style={{ width: 32, height: 40, borderRadius: 3, background: 'var(--ds-background-success-bold)', color: 'var(--ds-text-inverse)', fontSize: 9, fontWeight: 700, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: 4, boxSizing: 'border-box' }}>CSV</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={fileName}>{fileName}</div>
        <div style={{ font: 'var(--ds-font-body-small)', color: 'var(--ds-text-subtle)' }}>CSV</div>
      </div>
      <Button appearance="subtle" spacing="compact">Download</Button>
    </div>
  );
}

function table(node, key) {
  const head = (node.children || []).find((c) => c.type === 'ContentWrapper' && c.props?.name === 'head');
  const rows = (node.children || []).find((c) => c.type === 'ContentWrapper' && c.props?.name === 'rows');
  const empty = (node.children || []).find((c) => c.type === 'ContentWrapper' && c.props?.name === 'emptyView');
  const cell = (c, i) => ({ key: c.props?.cellKey ?? i, content: (c.children || []).map((x, j) => draw(x, j)), isSortable: c.props?.isSortable, width: c.props?.width });
  return (
    <DynamicTable
      key={key}
      head={head ? { cells: (head.children || []).map(cell) } : undefined}
      rows={(rows?.children || []).map((r, i) => ({ key: r.props?.rowKey ?? String(i), cells: (r.children || []).map(cell) }))}
      rowsPerPage={node.props?.rowsPerPage}
      emptyView={empty ? <>{(empty.children || []).map((x, j) => draw(x, j))}</> : undefined}
      defaultPage={1}
    />
  );
}

function draw(node, key) {
  if (!node) return null;
  if (node.type === 'String') return node.props.text;
  const p = node.props || {};
  const kids = (node.children || []).map((c, i) => draw(c, i));
  switch (node.type) {
    case 'Root': return <React.Fragment key={key}>{kids}</React.Fragment>;
    case 'Box': return <Box key={key} xcss={p.xcss ? xcss(typeof p.xcss === 'string' ? JSON.parse(p.xcss) : p.xcss) : undefined} {...pick(p, ['padding', 'backgroundColor'])}>{kids}</Box>;
    case 'Stack': return <Stack key={key} {...pick(p, ['space', 'alignInline', 'alignBlock', 'grow', 'spread'])}>{kids}</Stack>;
    case 'Inline': return <Inline key={key} {...pick(p, ['space', 'alignBlock', 'alignInline', 'spread', 'shouldWrap', 'rowSpace', 'separator', 'grow'])}>{kids}</Inline>;
    case 'Text': return <Text key={key} {...pick(p, ['size', 'color', 'weight', 'align', 'maxLines', 'as'])}>{kids}</Text>;
    case 'Heading': return <Heading key={key} size={p.size || 'medium'} as={p.as}>{kids}</Heading>;
    case 'Button': return <Button key={key} {...pick(p, ['appearance', 'spacing', 'isDisabled', 'isSelected', 'shouldFitContainer'])} onClick={noop}>{kids}</Button>;
    case 'LoadingButton': return <LoadingButton key={key} {...pick(p, ['appearance', 'spacing', 'isDisabled', 'isLoading', 'isSelected', 'shouldFitContainer'])} onClick={noop}>{kids}</LoadingButton>;
    case 'Pressable': return <Pressable key={key} isDisabled={p.isDisabled} onClick={noop} xcss={p.xcss ? xcss(typeof p.xcss === 'string' ? JSON.parse(p.xcss) : p.xcss) : undefined}>{kids}</Pressable>;
    case 'Lozenge': return <Lozenge key={key} {...pick(p, ['appearance', 'isBold', 'maxWidth'])}>{kids}</Lozenge>;
    case 'SectionMessage': return <SectionMessage key={key} {...pick(p, ['appearance', 'title'])}>{kids}</SectionMessage>;
    case 'Spinner': return <Spinner key={key} size={p.size} />;
    case 'Textfield': return <Textfield key={key} {...pick(p, ['isCompact', 'placeholder', 'width', 'isDisabled', 'isInvalid', 'id'])} value={p.value ?? ''} onChange={noop} />;
    case 'TextArea': return <TextArea key={key} {...pick(p, ['placeholder', 'isDisabled', 'resize', 'minimumRows', 'maxHeight', 'id'])} value={p.value ?? ''} onChange={noop} />;
    case 'Label': return <Label key={key} htmlFor={p.labelFor}>{kids}</Label>;
    case 'HelperMessage': return <HelperMessage key={key}>{kids}</HelperMessage>;
    case 'Link': return <Link key={key} href={p.href || '#'} target={p.openNewTab ? '_blank' : undefined}>{kids}</Link>;
    case 'List': return p.type === 'ordered' ? <ol key={key} className="ak-list">{kids}</ol> : <ul key={key} className="ak-list">{kids}</ul>;
    case 'ListItem': return <li key={key}>{kids}</li>;
    case 'DynamicTable': return table(node, key);
    case 'EmptyState': return <EmptyState key={key} header={p.header} description={p.description} />;
    case 'FileCard': return <FileCard key={key} fileName={p.fileName} />;
    case 'Toggle': return <Toggle key={key} id={p.id} isChecked={Boolean(p.isChecked)} onChange={noop} />;
    case 'User': return <Inline key={key} space="space.075" alignBlock="center"><Avatar size="xsmall" /><Text>A Jira user</Text></Inline>;
    case 'ModalTransition': return <ModalTransition key={key}>{kids}</ModalTransition>;
    case 'Modal': return <Modal key={key} width={p.width} onClose={noop}>{kids}</Modal>;
    case 'ModalHeader': return <ModalHeader key={key}>{kids}</ModalHeader>;
    case 'ModalTitle': return <ModalTitle key={key}>{kids}</ModalTitle>;
    case 'ModalBody': return <ModalBody key={key}>{kids}</ModalBody>;
    case 'ModalFooter': return <ModalFooter key={key}>{kids}</ModalFooter>;
    case 'Strong': return <strong key={key}>{kids}</strong>;
    case 'Em': return <em key={key}>{kids}</em>;
    case 'Badge': return <Badge key={key} appearance={p.appearance}>{textOf(node)}</Badge>;
    case 'Code': return <Code key={key}>{textOf(node)}</Code>;
    case 'CodeBlock': return <CodeBlock key={key} text={p.text || ''} language={p.language || 'text'} showLineNumbers={p.showLineNumbers !== false} />;
    case 'Tabs': return <Tabs key={key} id={p.id || 'tabs'} defaultSelected={p.selected ?? 0}>{kids}</Tabs>;
    case 'TabList': return <TabList key={key}>{kids}</TabList>;
    case 'Tab': return <Tab key={key}>{kids}</Tab>;
    case 'TabPanel': return <TabPanel key={key}><div style={{ paddingTop: 12, width: '100%' }}>{kids}</div></TabPanel>;
    case 'Select': {
      const opts = p.options || [];
      const value = p.value ?? p.defaultValue ?? null;
      return <div key={key} style={{ maxWidth: 360 }}><Select inputId={p.id} options={opts} value={value} placeholder={p.placeholder} isMulti={p.isMulti} onChange={noop} menuIsOpen={false} /></div>;
    }
    case 'UserPicker': {
      const n = Array.isArray(p.defaultValue) ? p.defaultValue.length : p.defaultValue ? 1 : 0;
      return (
        <Stack key={key} space="space.050">
          {p.label ? <Label>{p.label}</Label> : null}
          <div style={{ border: '2px solid var(--ds-border-input)', borderRadius: 3, padding: '4px 6px', minHeight: 28, display: 'flex', gap: 6, alignItems: 'center', background: 'var(--ds-background-input)' }}>
            {Array.from({ length: n }).map((_, i) => <span key={i} style={{ display: 'inline-flex', gap: 4, alignItems: 'center', background: 'var(--ds-background-neutral)', borderRadius: 3, padding: '0 6px' }}><Avatar size="xsmall" />A Jira user</span>)}
            {!n ? <span style={{ color: 'var(--ds-text-subtlest)' }}>{p.placeholder || 'Choose people'}</span> : null}
          </div>
          {p.description ? <HelperMessage>{p.description}</HelperMessage> : null}
        </Stack>
      );
    }
    case 'FilePicker': return (
      <div key={key} style={{ border: '2px dashed var(--ds-border)', borderRadius: 6, padding: 20, textAlign: 'center', color: 'var(--ds-text-subtle)' }}>
        {p.label ? <div style={{ fontWeight: 600, marginBottom: 4 }}>{p.label}</div> : null}
        Drag and drop a file here, or <span style={{ color: 'var(--ds-link)' }}>browse</span>
        {p.description ? <div style={{ font: 'var(--ds-font-body-small)', marginTop: 6 }}>{p.description}</div> : null}
      </div>
    );
    case 'Frame': return <div key={key} id="root-frame" style={{ width: '100%' }} />;
    case 'ProgressTracker': return <Tracker key={key} items={p.items} />;
    case 'StackBarChart': return <ChartStandIn key={key} p={p} />;
    case 'HorizontalStackBarChart': return <ChartStandIn key={key} p={p} horizontal />;
    case 'LinkButton': return <Button key={key} appearance={p.appearance} spacing={p.spacing} onClick={noop}>{kids}</Button>;
    case 'Tooltip': return <React.Fragment key={key}>{kids}</React.Fragment>;
    case 'ButtonGroup': return <ButtonGroup key={key} label={p.label}>{kids}</ButtonGroup>;
    case 'DatePicker': return <div key={key} style={{ maxWidth: 200 }}><DatePicker id={p.id} value={p.value ?? p.defaultValue ?? ''} placeholder={p.placeholder} dateFormat={p.dateFormat} onChange={noop} /></div>;
    case 'ProgressBar': return <ProgressBar key={key} value={p.value ?? 0} appearance={p.appearance} isIndeterminate={p.isIndeterminate} ariaLabel={p.ariaLabel || 'progress'} />;
    case 'RadioGroup': return <RadioGroup key={key} name={p.name} options={p.options || []} value={p.value ?? p.defaultValue ?? null} onChange={noop} />;
    default:
      return <span key={key} style={{ outline: '2px dashed red' }} title={`unmapped ${node.type}`}>{`[${node.type}] ${textOf(node)}`}</span>;
  }
}

const root = createRoot(document.getElementById('root'));
root.render(<>{draw(window.__DOC__, 'root')}</>);
