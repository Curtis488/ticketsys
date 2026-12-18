// Runs the same Express API as the local server, as a Netlify function.
import serverless from 'serverless-http';
import { getConnectionString } from '@netlify/database';
import { createDb } from '../../server/db.js';
import { createAppFromEnv } from '../../server/setup.js';

// Each running copy of the function answers one request at a time, so it needs few connections.
const db = createDb(getConnectionString(), { max: 3, idleTimeoutMillis: 10_000 });
const { app } = createAppFromEnv({ db, appUrl: process.env.APP_URL || process.env.URL });

const handle = serverless(app, {
  binary: ['image/*'],
  request(req, event, context) {
    req.waitUntil = context.waitUntil;
  },
});

// serverless-http speaks the older AWS event format, so translate to and from it.
export default async function api(request, context) {
  const url = new URL(request.url);
  const query = {};
  for (const [key, value] of url.searchParams) (query[key] ??= []).push(value);
  const result = await handle(
    {
      httpMethod: request.method,
      path: url.pathname,
      headers: Object.fromEntries(request.headers),
      multiValueQueryStringParameters: query,
      body: Buffer.from(await request.arrayBuffer()),
      requestContext: { identity: { sourceIp: context.ip } },
    },
    { waitUntil: (promise) => context.waitUntil(promise) }
  );

  const headers = new Headers(result.headers);
  for (const [name, values] of Object.entries(result.multiValueHeaders)) {
    for (const value of values) headers.append(name, value);
  }
  const empty = result.statusCode === 204 || result.statusCode === 304;
  const body = result.isBase64Encoded ? Buffer.from(result.body, 'base64') : result.body;
  return new Response(empty ? null : body, { status: result.statusCode, headers });
}

export const config = { path: '/api/*' };
