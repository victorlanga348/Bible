import { Body, Controller, Get, Param, Post, Query, UseFilters, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { LocalAccessGuard } from '../../../presentation/local-access.guard';
import { CurrentOwner } from '../../../presentation/current-owner';
import { StudyLibrary } from '../application/study-library';
import { StudyErrorFilter } from './study-error.filter';
import { createStudyBody, emptyQuery, errorView, reviseStudyBody, studyParams, studyQuery, studyView, studyQuestionBody, studyQuestionView } from './schemas';

const retryAfterHeaders = { 'Retry-After': { description: 'Espera opcional em segundos antes de nova ação explícita; não há retry automático.', schema: { type: 'integer', minimum: 1, maximum: 86400 } } };

@ApiTags('study')
@ApiBearerAuth()
@ApiResponse({ status: 400, standardSchema: z.union([
  errorView('VALIDATION_ERROR', 'Entrada inválida.'),
  errorView('STUDY_GENERATION_INPUT', 'A passagem é demasiado longa para o estudo local. Seleciona um versículo ou um trecho mais curto.'),
  errorView('STUDY_BOOK_CAPACITY', 'O livro inteiro excede a capacidade disponível do serviço gratuito. Nenhum capítulo foi cortado; tenta novamente quando houver capacidade.'),
]) })
@ApiResponse({ status: 401, standardSchema: errorView('UNAUTHORIZED', 'Autenticação necessária.') })
@ApiResponse({ status: 404, standardSchema: errorView('NOT_FOUND', 'Recurso não encontrado.') })
@ApiResponse({ status: 500, standardSchema: errorView('INTERNAL_ERROR', 'Erro interno.') })
@ApiResponse({ status: 503, headers: retryAfterHeaders, standardSchema: z.union([
  errorView('STUDY_GENERATION_UNAVAILABLE', 'Não foi possível gerar as seis respostas. O serviço de estudo está indisponível; tenta novamente.'),
  errorView('STUDY_SETUP_REQUIRED', 'Configura a chave gratuita do OpenRouter neste computador para gerar o estudo.'),
  errorView('STUDY_QUESTION_UNAVAILABLE', 'Não foi possível responder à pergunta. O serviço gratuito está indisponível; tenta novamente mais tarde.'),
  errorView('STUDY_PROVIDER_BUSY', 'O fornecedor gratuito está temporariamente ocupado. Aguarda e tenta novamente; não será usado um modelo pago.'),
]) })
@ApiResponse({ status: 429, headers: retryAfterHeaders, standardSchema: errorView('STUDY_FREE_QUOTA', 'O serviço gratuito atingiu o limite temporário. Tenta mais tarde; não será usado um modelo pago.') })
@UseFilters(StudyErrorFilter)
@UseGuards(LocalAccessGuard)
@Controller('studies')
export class StudyController {
  constructor(private readonly library: StudyLibrary) {}
  @Post(':id/questions')
  @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
  @ApiResponse({ status: 201, standardSchema: studyQuestionView })
  async ask(@CurrentOwner() owner: string, @Param({ schema: studyParams }) params: z.infer<typeof studyParams>, @Body({ schema: studyQuestionBody }) body: z.infer<typeof studyQuestionBody>, @Query({ schema: emptyQuery }) query: z.infer<typeof emptyQuery>) {
    void query; return studyQuestionView.parse(await this.library.ask(owner, params.id, body.studyVersion, body.question));
  }
  @Post()
  @ApiResponse({ status: 201, standardSchema: studyView })
  async create(@CurrentOwner() owner: string, @Body({ schema: createStudyBody }) body: z.infer<typeof createStudyBody>, @Query({ schema: emptyQuery }) query: z.infer<typeof emptyQuery>) {
    void query; return studyView.parse(await this.library.create(owner, body.translationId, body.reference, body.guided));
  }
  @Get(':id')
  @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
  @ApiQuery({ name: 'version', required: false, schema: { type: 'integer', minimum: 1, maximum: Number.MAX_SAFE_INTEGER } })
  @ApiResponse({ status: 200, standardSchema: studyView })
  async read(@CurrentOwner() owner: string, @Param({ schema: studyParams }) params: z.infer<typeof studyParams>, @Query({ schema: studyQuery }) query: z.infer<typeof studyQuery>) {
    return studyView.parse(await this.library.read(owner, params.id, query.version));
  }
  @Post(':id/versions')
  @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
  @ApiResponse({ status: 201, standardSchema: studyView })
  @ApiResponse({ status: 409, standardSchema: errorView('CONFLICT', 'Não foi possível criar esta versão.') })
  async revise(@CurrentOwner() owner: string, @Param({ schema: studyParams }) params: z.infer<typeof studyParams>, @Body({ schema: reviseStudyBody }) body: z.infer<typeof reviseStudyBody>, @Query({ schema: emptyQuery }) query: z.infer<typeof emptyQuery>) {
    void query; return studyView.parse(await this.library.revise(owner, params.id, body.expectedVersion, body.guided));
  }
}
