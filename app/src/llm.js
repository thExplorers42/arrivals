// Forge LLM call for reading a supplier reply: one forced tool call, retried once if malformed.
import { chat } from '@forge/llm';
import { SYSTEM, TOOL_NAME, TOOL_SCHEMA, buildUserPrompt, validateExtraction } from './core/extract.js';

export const DEFAULT_MODEL = 'claude-sonnet-5-5'; // chosen by eval/RESULTS.md

// Forge LLM answers 429 (FORGE_LLMS_USAGE_QUOTA_EXCEEDED) when the app's hourly usage quota, shared by every
// installation, is used up. It resets at the start of the next hour (UTC), so retrying now can't help.
export const isQuotaError = (e) => e?.status === 429 || /QUOTA_EXCEEDED/.test(`${e?.code || ''} ${e?.message || ''}`);
export const QUOTA_REASON = "Arrivals' hourly limit for AI reading was reached, so this reply wasn't read. Add it again with Add supplier update after the hour, or record the dates yourself";

export async function readReply(input, { model = DEFAULT_MODEL } = {}) {
  const messages = [
    { role: 'system', content: SYSTEM },
    { role: 'user', content: buildUserPrompt(input) },
  ];
  const t0 = Date.now();
  let lastErr;
  let usage = { input_tokens: 0, output_tokens: 0 };
  for (let attempt = 1; attempt <= 2; attempt++) {
    let res;
    try {
      res = await chat({
        model,
        messages,
        max_completion_tokens: 1500,
        temperature: 0,
        tools: [{ type: 'function', function: { name: TOOL_NAME, description: 'Record what the supplier says about delivery.', parameters: TOOL_SCHEMA } }],
        tool_choice: { type: 'function', function: { name: TOOL_NAME } },
      });
    } catch (e) {
      lastErr = e;
      if (isQuotaError(e)) break;
      continue;
    }
    usage = {
      input_tokens: usage.input_tokens + (res?.usage?.input_tokens || 0),
      output_tokens: usage.output_tokens + (res?.usage?.output_tokens || 0),
    };
    const call = res?.choices?.[0]?.message?.tool_calls?.find((c) => c.function?.name === TOOL_NAME);
    let args = call?.function?.arguments;
    if (typeof args === 'string') {
      try { args = JSON.parse(args); } catch { args = null; }
    }
    if (args && typeof args === 'object' && Array.isArray(args.statements)) {
      const result = validateExtraction(args, input);
      console.log('read reply', JSON.stringify({ model, ms: Date.now() - t0, attempt, usage, statements: args.statements.length, needsHuman: result.needsHuman, dropped: result.dropped.length }));
      return { raw: args, result, usage, ms: Date.now() - t0, model, attempts: attempt };
    }
    lastErr = new Error(`No usable ${TOOL_NAME} call (finish_reason ${res?.choices?.[0]?.finish_reason})`);
  }
  const quota = isQuotaError(lastErr);
  console.log('read reply failed', JSON.stringify({ model, ms: Date.now() - t0, quota, error: String(lastErr?.message || lastErr) }));
  // Never guess: an unreadable reply goes to the buyer.
  return {
    raw: null,
    result: { lines: {}, needsHuman: true, reasons: [quota ? QUOTA_REASON : "Arrivals couldn't read this reply automatically"], noNewInfo: false, dropped: [], language: null },
    usage, ms: Date.now() - t0, model, attempts: quota ? 1 : 2, quota, error: String(lastErr?.message || lastErr),
  };
}
