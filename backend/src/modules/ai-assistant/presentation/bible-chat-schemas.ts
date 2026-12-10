import { z } from 'zod';
import { validChatText } from '../domain/bible-chat';

const text = (maximum: number) => z.string().trim().refine(value => validChatText(value, maximum));
const positive = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const study = z.strictObject({ id: z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i), version: positive });
export const bibleChatBody = z.strictObject({ question: text(2000),
  history: z.array(z.strictObject({ question: text(2000), text: text(12000) })).max(4).optional(), study: study.optional(),
});
export const bibleChatView = z.strictObject({ question: text(2000), text: text(12000),
  references: z.array(z.strictObject({ bookCode: z.string().regex(/^[A-Z0-9]{3}$/), chapter: positive, verse: positive, text: z.string().refine(value => validChatText(value, 12000)) })).max(8),
  warnings: z.array(text(2000)).max(1), modelId: text(256), promptVersion: text(256),
  study: study.extend({ reference: text(256) }).optional(),
});
