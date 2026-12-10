import { EventEmitter } from 'node:events';
import type { ArgumentsHost } from '@nestjs/common';
import type { Response } from 'express';
import { BibleChatController } from '../../../src/modules/ai-assistant/presentation/bible-chat.controller';
import { BibleChatErrorFilter } from '../../../src/modules/ai-assistant/presentation/bible-chat-error.filter';
import { BibleChatLibrary, BibleChatInputError, BibleChatUnavailableError } from '../../../src/modules/ai-assistant/application/bible-chat-library';
import { AuthenticationError } from '../../../src/infrastructure/access-token';
import { StudyNotFoundError, StudyGenerationInputError, StudyGenerationSetupError, StudyGenerationQuotaError, StudyGenerationBusyError, StudyGenerationUnavailableError } from '../../../src/modules/study/application/errors';

const answer = { question: 'Q', text: 'Explicit transport double.', references: [], warnings: [], modelId: 'technical-double', promptVersion: 'technical-v1' };
it.each([false, true])('propagates premature connection closure only while the response is unfinished (%s)', async ended => {
  let complete: (value: typeof answer) => void = () => {}; let signal: AbortSignal | undefined;
  const library = { ask: (_owner: string, _input: unknown, value: AbortSignal) => { signal = value; return new Promise<typeof answer>(resolve => { complete = resolve; }); } } as unknown as BibleChatLibrary;
  const response = Object.assign(new EventEmitter(), { writableEnded: ended });
  const pending = new BibleChatController(library).ask('owner', { question: 'Q' }, {}, response as unknown as Response);
  response.emit('close'); expect(signal?.aborted).toBe(!ended); complete(answer); await expect(pending).resolves.toEqual(answer); expect(response.listenerCount('close')).toBe(0);
});
it('cleans the close listener when provider work fails', async () => {
  const failure = new Error('Technical unavailable'); const library = { ask: async () => { throw failure; } } as unknown as BibleChatLibrary;
  const response = Object.assign(new EventEmitter(), { writableEnded: false });
  await expect(new BibleChatController(library).ask('owner', { question: 'Q', history: [{ question: 'Earlier', text: 'Earlier reply' }], study: { id: '00000000-0000-4000-8000-000000000001', version: 1 } }, {}, response as unknown as Response)).rejects.toBe(failure);
  expect(response.listenerCount('close')).toBe(0);
});
it.each([
  [new AuthenticationError(), 401, 'UNAUTHORIZED'], [new BibleChatInputError(), 400, 'VALIDATION_ERROR'], [new BibleChatUnavailableError(), 503, 'BIBLE_CHAT_UNAVAILABLE'], [new StudyNotFoundError(), 404, 'NOT_FOUND'],
  [new StudyGenerationInputError(), 400, 'BIBLE_CHAT_CAPACITY'], [new StudyGenerationSetupError(), 503, 'BIBLE_CHAT_SETUP_REQUIRED'], [new StudyGenerationQuotaError(), 429, 'STUDY_FREE_QUOTA'], [new StudyGenerationBusyError(), 503, 'STUDY_PROVIDER_BUSY'], [new StudyGenerationUnavailableError(), 503, 'BIBLE_CHAT_UNAVAILABLE'],
])('sanitizes the transport failure %p with status %i', (error, status, code) => {
  const json = jest.fn(), setHeader = jest.fn(), response = { status: jest.fn(() => ({ json })), setHeader };
  error.message = 'Private upstream details must not reach the client';
  new BibleChatErrorFilter().catch(error, { switchToHttp: () => ({ getResponse: () => response }) } as unknown as ArgumentsHost);
  expect(response.status).toHaveBeenCalledWith(status); expect(JSON.stringify(json.mock.calls)).not.toContain(error.message);
  expect(json).toHaveBeenCalledWith({ error: { code, message: expect.stringMatching(/\S/) } });
});
it.each([30, 86400, 0, -1, 86401, NaN, 1.5])('only forwards a finite bounded Retry-After %p', seconds => {
  const error = new StudyGenerationBusyError(); error.retryAfterSeconds = seconds;
  const response = { status: () => ({ json: jest.fn() }), setHeader: jest.fn() };
  new BibleChatErrorFilter().catch(error, { switchToHttp: () => ({ getResponse: () => response }) } as unknown as ArgumentsHost);
  if (seconds === 30 || seconds === 86400) expect(response.setHeader).toHaveBeenCalledWith('Retry-After', String(seconds)); else expect(response.setHeader).not.toHaveBeenCalled();
});
