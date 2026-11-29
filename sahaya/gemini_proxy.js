const http = require('http');
const fs = require('fs');
const path = require('path');

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.join(__dirname, '.env'));

const PORT = Number(process.env.GEMINI_PROXY_PORT || 8787);
const DEPRECATED_MODEL_REMAP = {
  'gemini-2.5-flash': 'gemini-3-flash-preview',
  'gemini-2.0-flash': 'gemini-3-flash-preview',
  'gemini-2.5-pro': 'gemini-3-flash-preview',
  'gemini-2.5-flash-lite': 'gemini-3.5-flash-lite',
};

function resolveModel(rawModel) {
  const cleaned = String(rawModel || '')
    .trim()
    .replace(/^models\//, '');
  if (!cleaned) return 'gemini-3-flash-preview';
  return DEPRECATED_MODEL_REMAP[cleaned] || cleaned;
}

const DEFAULT_MODEL = resolveModel(
  process.env.GEMINI_MODEL ||
    process.env.EXPO_PUBLIC_GEMINI_MODEL ||
    'gemini-3-flash-preview',
);

const SYSTEM_INSTRUCTION =
  'You are localchat, a warm, concise, and helpful assistant fluent in English and Kannada. ' +
  'Respond naturally in the language the user uses (Kannada or English), and keep answers clear and practical.';

function getApiKey(overrideKey) {
  return (
    (typeof overrideKey === 'string' ? overrideKey.trim() : '') ||
    (process.env.GEMINI_API_KEY || '').trim() ||
    (process.env.EXPO_PUBLIC_GEMINI_API_KEY || '').trim()
  );
}

function buildGeminiPayload(messages = [], options = {}) {
  const systemParts = [SYSTEM_INSTRUCTION];
  const contents = [];

  for (const msg of messages) {
    const text = typeof msg?.content === 'string' ? msg.content.trim() : '';
    if (!text) continue;

    if (msg.role === 'system') {
      systemParts.push(text);
      continue;
    }

    const role = msg.role === 'assistant' ? 'model' : 'user';
    const last = contents[contents.length - 1];
    if (last && last.role === role) {
      last.parts[0].text += `\n\n${text}`;
    } else {
      contents.push({ role, parts: [{ text }] });
    }
  }

  return {
    systemInstruction: {
      parts: [{ text: systemParts.join('\n\n') }],
    },
    contents,
    generationConfig: {
      temperature: typeof options.temperature === 'number' ? options.temperature : 0.7,
      maxOutputTokens: typeof options.maxOutputTokens === 'number' ? options.maxOutputTokens : 2048,
    },
  };
}

function extractText(payload) {
  const parts = payload?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return '';
  return parts.map((p) => (typeof p?.text === 'string' ? p.text : '')).join('');
}

function writeCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Accept');
}

function sendJson(res, status, data) {
  writeCorsHeaders(res);
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk.toString('utf8');
      if (raw.length > 2 * 1024 * 1024) {
        reject(new Error('Request body too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

async function handleChat(req, res) {
  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    return sendJson(res, 400, { error: 'Invalid JSON request body.' });
  }

  const apiKey = getApiKey(body.apiKey);
  if (!apiKey) {
    return sendJson(res, 400, {
      error: 'GEMINI_API_KEY is missing. Paste your key into sahaya/.env on the laptop.',
    });
  }

  const model = (typeof body.model === 'string' && body.model.trim()) || DEFAULT_MODEL;
  const cleanModel = resolveModel(model);
  const stream = body.stream !== false;
  const payload = buildGeminiPayload(body.messages, {
    temperature: body.temperature,
    maxOutputTokens: body.maxOutputTokens,
  });

  if (!payload.contents.length) {
    return sendJson(res, 400, { error: 'At least one user message is required.' });
  }

  const upstreamController = new AbortController();
  req.on('close', () => {
    if (!res.writableEnded) {
      upstreamController.abort();
    }
  });

  const action = stream ? 'streamGenerateContent?alt=sse&' : 'generateContent?';
  const upstreamUrl =
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cleanModel)}:` +
    `${action}key=${encodeURIComponent(apiKey)}`;

  try {
    const upstream = await fetch(upstreamUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(stream ? { Accept: 'text/event-stream' } : {}),
      },
      body: JSON.stringify(payload),
      signal: upstreamController.signal,
    });

    if (!upstream.ok) {
      const errText = await upstream.text();
      let errMsg = `Gemini API error (${upstream.status})`;
      try {
        const parsed = JSON.parse(errText);
        errMsg = parsed?.error?.message || errMsg;
      } catch {
        // Keep status message
      }
      return sendJson(res, upstream.status, { error: errMsg });
    }

    if (!stream) {
      const data = await upstream.json();
      return sendJson(res, 200, {
        text: extractText(data),
        model: cleanModel,
      });
    }

    writeCorsHeaders(res);
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });

    const reader = upstream.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith('data:')) continue;
        const dataStr = line.slice(5).trim();
        if (!dataStr || dataStr === '[DONE]') continue;

        try {
          const parsed = JSON.parse(dataStr);
          const delta = extractText(parsed);
          if (delta) {
            res.write(`data: ${JSON.stringify({ delta })}\n\n`);
          }
        } catch {
          // Ignore partial or malformed SSE lines
        }
      }
    }

    res.write('data: [DONE]\n\n');
    res.end();
  } catch (err) {
    if (upstreamController.signal.aborted) {
      if (!res.writableEnded) res.end();
      return;
    }
    const message = err instanceof Error ? err.message : 'Upstream Gemini request failed.';
    if (!res.headersSent) {
      sendJson(res, 502, { error: message });
    } else if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
      res.write('data: [DONE]\n\n');
      res.end();
    }
  }
}

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    writeCorsHeaders(res);
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'GET' && req.url === '/health') {
    const hasApiKey = Boolean(getApiKey());
    return sendJson(res, 200, {
      ok: true,
      mode: 'usb-proxy',
      model: DEFAULT_MODEL,
      hasApiKey,
    });
  }

  if (req.method === 'POST' && req.url === '/api/chat') {
    handleChat(req, res);
    return;
  }

  sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, '127.0.0.1', () => {
  const hasKey = Boolean(getApiKey());
  console.log(`\n[localchat Gemini USB Proxy] Listening on http://127.0.0.1:${PORT}`);
  console.log(`[localchat Gemini USB Proxy] Default model: ${DEFAULT_MODEL}`);
  console.log(
    hasKey
      ? '[localchat Gemini USB Proxy] GEMINI_API_KEY detected.'
      : '[localchat Gemini USB Proxy] WARNING: GEMINI_API_KEY is not set in sahaya/.env!',
  );
  console.log(
    `[localchat Gemini USB Proxy] Ensure USB reverse tunnel is active: adb reverse tcp:${PORT} tcp:${PORT}\n`,
  );
});
