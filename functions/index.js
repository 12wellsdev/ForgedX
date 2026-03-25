const {onCall, HttpsError} = require('firebase-functions/v2/https');
const {defineSecret} = require('firebase-functions/params');

const anthropicKey = defineSecret('ANTHROPIC_API_KEY');

/**
 * Proxies Anthropic API calls server-side so the API key is never exposed
 * to the client. Accepts the same payload shape as the Anthropic Messages API.
 */
exports.anthropicProxy = onCall(
  {secrets: [anthropicKey], cors: true},
  async (request) => {
    const {model, max_tokens, messages, system} = request.data;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      throw new HttpsError('invalid-argument', 'messages array is required');
    }

    const body = {model: model || 'claude-sonnet-4-20250514', max_tokens: max_tokens || 1024, messages};
    if (system) body.system = system;

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': anthropicKey.value(),
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new HttpsError('internal', `Anthropic API error: ${res.status} ${err}`);
    }

    return await res.json();
  }
);
