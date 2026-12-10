import { Catch, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { AuthenticationError } from '../../../infrastructure/access-token';
import { BibleChatInputError, BibleChatUnavailableError } from '../application/bible-chat-library';
import { StudyNotFoundError, StudyGenerationInputError, StudyGenerationSetupError, StudyGenerationQuotaError, StudyGenerationBusyError, StudyGenerationUnavailableError } from '../../study/application/errors';

@Catch(AuthenticationError, BibleChatInputError, BibleChatUnavailableError, StudyNotFoundError, StudyGenerationInputError, StudyGenerationSetupError, StudyGenerationQuotaError, StudyGenerationUnavailableError)
export class BibleChatErrorFilter implements ExceptionFilter {
  catch(error: Error, host: ArgumentsHost): void {
    const [status, code, message] = error instanceof AuthenticationError ? [401, 'UNAUTHORIZED', 'Entra na tua conta para conversar com o assistente.']
      : error instanceof BibleChatInputError ? [400, 'VALIDATION_ERROR', 'A pergunta ou o contexto enviado é inválido.']
      : error instanceof StudyNotFoundError ? [404, 'NOT_FOUND', 'O estudo anexado não está disponível nesta conta. Remove o anexo ou escolhe outro estudo.']
      : error instanceof StudyGenerationSetupError ? [503, 'BIBLE_CHAT_SETUP_REQUIRED', 'O serviço gratuito ainda não está configurado neste computador. Configura-o antes de enviar novamente.']
      : error instanceof StudyGenerationQuotaError ? [429, 'STUDY_FREE_QUOTA', 'O serviço gratuito atingiu um limite temporário. A pergunta foi preservada; tenta mais tarde.']
      : error instanceof StudyGenerationBusyError ? [503, 'STUDY_PROVIDER_BUSY', 'O fornecedor gratuito está temporariamente ocupado. A pergunta foi preservada; tenta mais tarde.']
      : error instanceof StudyGenerationInputError ? [400, 'BIBLE_CHAT_CAPACITY', 'O contexto anexado excede a capacidade disponível. Remove o anexo ou inicia uma nova conversa.']
      : [503, 'BIBLE_CHAT_UNAVAILABLE', 'Não foi possível obter uma resposta do serviço gratuito. A pergunta foi preservada; tenta novamente mais tarde.'];
    const response = host.switchToHttp().getResponse<Response>();
    const seconds = error instanceof StudyGenerationQuotaError || error instanceof StudyGenerationBusyError ? error.retryAfterSeconds : undefined;
    if (typeof seconds === 'number' && Number.isSafeInteger(seconds) && seconds > 0 && seconds <= 86400) response.setHeader('Retry-After', String(seconds));
    response.status(status as number).json({ error: { code, message } });
  }
}
