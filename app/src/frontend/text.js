/** What a person should read when a call fails: without Forge's "There was an error invoking the function - " or "Error: ". */
export const errorText = (e) => String(e?.message || e)
  .replace(/^There was an error invoking the function\s*-\s*/i, '')
  .replace(/^Error:\s*/, '');
