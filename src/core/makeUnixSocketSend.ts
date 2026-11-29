import { request as nodeHttpRequest } from 'node:http';
import type { ApiSend } from '@inixiative/api-client';

const isRedirect = (status: number) => status >= 300 && status < 400;
const isBodiless = (status: number) => status === 204 || status === 205 || status === 304;

export const makeUnixSocketSend =
  (socketPath: string, { timeoutMs = 30_000 }: { readonly timeoutMs?: number } = {}): ApiSend =>
  async (request) => {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(timeoutMs)]);
    const { pathname, search } = new URL(request.url);
    const body = request.body ? Buffer.from(await request.arrayBuffer()) : undefined;
    const headers = {
      ...Object.fromEntries(request.headers),
      ...(body ? { 'Content-Length': String(body.byteLength) } : {}),
    };
    return new Promise<Response>((resolve, reject) => {
      if (signal.aborted) return reject(signal.reason);
      const outgoing = nodeHttpRequest(
        { socketPath, method: request.method, path: `${pathname}${search}`, headers },
        (incoming) => {
          const status = incoming.statusCode ?? 0;
          // why: api-client sends with redirect 'error', and fetch refuses a redirect the same way.
          if (isRedirect(status) && request.redirect === 'error') {
            incoming.destroy();
            return reject(new TypeError('redirect refused'));
          }
          const chunks: Buffer[] = [];
          incoming.on('data', (chunk: Buffer) => chunks.push(chunk));
          incoming.on('error', reject);
          incoming.on('close', () => {
            if (!incoming.complete) reject(new Error('socket response closed early'));
          });
          incoming.on('end', () => {
            const responseHeaders = new Headers();
            for (const [name, value] of Object.entries(incoming.headers)) {
              for (const each of [value ?? []].flat()) responseHeaders.append(name, each);
            }
            const buffer = Buffer.concat(chunks);
            const responseBody = isBodiless(status) || buffer.byteLength === 0 ? null : buffer;
            resolve(new Response(responseBody, { status, headers: responseHeaders }));
          });
        },
      );
      signal.addEventListener('abort', () => outgoing.destroy(signal.reason), {
        once: true,
      });
      outgoing.on('error', reject);
      outgoing.end(body);
    });
  };
