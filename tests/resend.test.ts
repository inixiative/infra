import { describe, expect, it } from 'bun:test';
import { makeBearerClient } from '../src/core/makeBearerClient.ts';
import { ensureResendDomain, RESEND_API_URL, resendOperations } from '../src/resend/index.ts';
import { stubSend } from './stubSend.ts';

const domain = {
  id: 'dom_1',
  name: 'mail.example.test',
  status: 'pending',
  region: 'us-east-1',
  created_at: '2026-11-29T00:00:00.000Z',
  records: [
    {
      record: 'SPF',
      name: 'send',
      type: 'MX',
      ttl: 'Auto',
      status: 'pending',
      value: 'feedback-smtp.us-east-1.amazonses.com',
      priority: 10,
    },
  ],
};
const listed = { ...domain, records: undefined };

describe('resend', () => {
  it('registers a domain with the API key', async () => {
    const { requests, send } = stubSend(() => Response.json(domain));
    const client = makeBearerClient({ baseUrl: RESEND_API_URL, token: async () => 're_key', send });
    expect(await resendOperations['domains.create'](client, { name: domain.name })).toEqual(domain);
    expect(requests[0]).toMatchObject({
      method: 'POST',
      path: '/domains',
      body: { name: domain.name },
    });
    expect(requests[0]?.headers.get('Authorization')).toBe('Bearer re_key');
  });

  it('finds a registered domain and reads its records instead of registering it again', async () => {
    const { requests, send } = stubSend((request) =>
      request.path === '/domains' ? Response.json({ data: [listed] }) : Response.json(domain),
    );
    expect(
      await ensureResendDomain(
        makeBearerClient({ baseUrl: RESEND_API_URL, token: async () => 'k', send }),
        { name: domain.name },
      ),
    ).toEqual(domain);
    expect(requests.map((request) => `${request.method} ${request.path}`)).toEqual([
      'GET /domains',
      'GET /domains/dom_1',
    ]);
  });

  it('registers the domain when the list does not hold it', async () => {
    const { requests, send } = stubSend((request) =>
      request.method === 'GET' ? Response.json({ data: [] }) : Response.json(domain),
    );
    await ensureResendDomain(
      makeBearerClient({ baseUrl: RESEND_API_URL, token: async () => 'k', send }),
      { name: domain.name },
    );
    expect(requests.map((request) => request.method)).toEqual(['GET', 'POST']);
  });

  it('asks Resend to check the records and keeps its message on failure', async () => {
    const ok = stubSend(() => Response.json({ object: 'domain', id: 'dom_1' }));
    await resendOperations['domains.verify'](
      makeBearerClient({ baseUrl: RESEND_API_URL, token: async () => 'k', send: ok.send }),
      {
        domainId: 'dom_1',
      },
    );
    expect(ok.requests[0]).toMatchObject({ method: 'POST', path: '/domains/dom_1/verify' });

    const failed = stubSend(() =>
      Response.json(
        { name: 'validation_error', message: 'Domain not found', statusCode: 404 },
        { status: 404 },
      ),
    );
    await expect(
      resendOperations['domains.read'](
        makeBearerClient({ baseUrl: RESEND_API_URL, token: async () => 'k', send: failed.send }),
        {
          domainId: 'dom_1',
        },
      ),
    ).rejects.toMatchObject({ code: 'provider_not_found', detail: 'Domain not found' });
  });
});
