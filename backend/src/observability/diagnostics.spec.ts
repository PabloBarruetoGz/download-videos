import { Diagnostics, errorDetails, requestContext } from './diagnostics';

describe('Diagnostics', () => {
  const original = { ...process.env };
  afterEach(() => {
    for (const key of ['AXIOM_TOKEN', 'AXIOM_DATASET', 'AXIOM_DOMAIN']) {
      if (original[key] === undefined) delete process.env[key];
      else process.env[key] = original[key];
    }
    jest.restoreAllMocks();
  });

  it('removes messages, URLs and paths from error details', () => {
    const error = Object.assign(new TypeError('https://example.com/?token=secret'), {
      stack:
        'TypeError: secret\n    at run (/private/user/service.ts:12:4)\n    at https://example.com/?token=secret',
      code: 'ENOENT',
    });
    expect(errorDetails(error)).toEqual({
      errorName: 'TypeError',
      frames: ['service.ts:12:4'],
      errorCode: 'ENOENT',
    });
  });

  it('ships structured events with request correlation to the configured dataset', async () => {
    process.env.AXIOM_TOKEN = 'test-token';
    process.env.AXIOM_DATASET = 'test-events';
    process.env.AXIOM_DOMAIN = 'us-east-1.aws.edge.axiom.co';
    const fetchMock = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify({ ingested: 1, failed: 0 }), { status: 200 }));
    jest.spyOn(process.stdout, 'write').mockImplementation(() => true);
    const diagnostics = new Diagnostics();
    requestContext.run({ requestId: 'request-123' }, () =>
      diagnostics.emit('info', 'test.event', { durationMs: 42 }),
    );
    await diagnostics.onApplicationShutdown();
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('https://us-east-1.aws.edge.axiom.co/v1/ingest/test-events');
    expect(options?.headers).toMatchObject({ Authorization: 'Bearer test-token' });
    expect(JSON.parse(String(options?.body))).toMatchObject({
      event: 'test.event',
      requestId: 'request-123',
      durationMs: 42,
    });
  });

  it('keeps local logging working when Axiom is not configured', async () => {
    delete process.env.AXIOM_TOKEN;
    delete process.env.AXIOM_DATASET;
    const fetchMock = jest.spyOn(globalThis, 'fetch');
    jest.spyOn(process.stdout, 'write').mockImplementation(() => true);
    const diagnostics = new Diagnostics();
    diagnostics.emit('info', 'test.event');
    await diagnostics.onApplicationShutdown();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
