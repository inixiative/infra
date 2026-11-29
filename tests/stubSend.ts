import type { ApiSend } from '@inixiative/api-client';

export type RecordedRequest = {
  method: string;
  path: string;
  query: URLSearchParams;
  headers: Headers;
  body: unknown;
};

export const stubSend = (answer: (request: RecordedRequest) => Response) => {
  const requests: RecordedRequest[] = [];
  const send: ApiSend = async (request) => {
    const url = new URL(request.url);
    const text = await request.text();
    const recorded = {
      method: request.method,
      path: url.pathname,
      query: url.searchParams,
      headers: request.headers,
      body: text ? JSON.parse(text) : undefined,
    };
    requests.push(recorded);
    return answer(recorded);
  };
  return { requests, send };
};
