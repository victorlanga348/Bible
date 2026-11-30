import { Catch, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { AuthenticationError } from '../../../infrastructure/access-token';
import { StudyInputError, StudyNotFoundError, StudyConflictError, StudyGenerationInputError, StudyGenerationUnavailableError, StudyGenerationSetupError, StudyGenerationQuotaError, StudyGenerationBusyError, StudyBookCapacityError, StudyQuestionUnavailableError } from '../application/errors';

@Catch(AuthenticationError, StudyInputError, StudyNotFoundError, StudyConflictError, StudyGenerationInputError, StudyGenerationUnavailableError, StudyGenerationSetupError, StudyGenerationQuotaError)
export class StudyErrorFilter implements ExceptionFilter {
  catch(exception: Error, host: ArgumentsHost): void {
    const [status, code, message] = exception instanceof AuthenticationError ? [401, 'UNAUTHORIZED', 'Autenticação necessária.']
      : exception instanceof StudyGenerationSetupError ? [503, 'STUDY_SETUP_REQUIRED', 'Configura a chave gratuita do OpenRouter neste computador para gerar o estudo.']
        : exception instanceof StudyGenerationQuotaError ? [429, 'STUDY_FREE_QUOTA', 'O serviço gratuito atingiu o limite temporário. Tenta mais tarde; não será usado um modelo pago.']
      : exception instanceof StudyGenerationBusyError ? [503, 'STUDY_PROVIDER_BUSY', 'O fornecedor gratuito está temporariamente ocupado. Aguarda e tenta novamente; não será usado um modelo pago.']
      : exception instanceof StudyQuestionUnavailableError ? [503, 'STUDY_QUESTION_UNAVAILABLE', 'Não foi possível responder à pergunta. O serviço gratuito está indisponível; tenta novamente mais tarde.']
      : exception instanceof StudyGenerationUnavailableError ? [503, 'STUDY_GENERATION_UNAVAILABLE', 'Não foi possível gerar as seis respostas. O serviço de estudo está indisponível; tenta novamente.']
        : exception instanceof StudyBookCapacityError ? [400, 'STUDY_BOOK_CAPACITY', 'O livro inteiro excede a capacidade disponível do serviço gratuito. Nenhum capítulo foi cortado; tenta novamente quando houver capacidade.']
        : exception instanceof StudyGenerationInputError ? [400, 'STUDY_GENERATION_INPUT', 'A passagem é demasiado longa para o estudo local. Seleciona um versículo ou um trecho mais curto.']
      : exception instanceof StudyInputError ? [400, 'VALIDATION_ERROR', 'Entrada inválida.']
        : exception instanceof StudyNotFoundError ? [404, 'NOT_FOUND', 'Recurso não encontrado.']
          : [409, 'CONFLICT', 'Não foi possível criar esta versão.'];
    console.info(JSON.stringify({ component: 'http', code, status }));
    const response = host.switchToHttp().getResponse<Response>();
    const seconds = exception instanceof StudyGenerationQuotaError || exception instanceof StudyGenerationBusyError ? exception.retryAfterSeconds : undefined;
    if (typeof seconds === 'number' && Number.isSafeInteger(seconds) && seconds > 0 && seconds <= 86400) response.setHeader('Retry-After', String(seconds));
    response.status(status as number).json({ error: { code, message } });
  }
}
