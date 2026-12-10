import { Body, Controller, Post, Query, Res, UseFilters, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { z } from 'zod';
import type { Response } from 'express';
import { LocalAccessGuard } from '../../../presentation/local-access.guard';
import { CurrentOwner } from '../../../presentation/current-owner';
import { BibleChatLibrary } from '../application/bible-chat-library';
import { BibleChatErrorFilter } from './bible-chat-error.filter';
import { bibleChatBody, bibleChatView } from './bible-chat-schemas';
import { emptyQuery } from './schemas';

@ApiTags('ai-assistant')
@ApiBearerAuth()
@UseGuards(LocalAccessGuard)
@UseFilters(BibleChatErrorFilter)
@Controller('assistant')
export class BibleChatController {
  constructor(private readonly library: BibleChatLibrary) {}
  @Post('questions')
  @ApiResponse({ status: 201, standardSchema: bibleChatView })
  async ask(@CurrentOwner() owner: string, @Body({ schema: bibleChatBody }) body: z.infer<typeof bibleChatBody>, @Query({ schema: emptyQuery }) query: z.infer<typeof emptyQuery>, @Res({ passthrough: true }) response: Response) {
    void query;
    const controller = new AbortController();
    const closed = () => { if (!response.writableEnded) controller.abort(); };
    response.once('close', closed);
    try { return bibleChatView.parse(await this.library.ask(owner, { question: body.question, ...(body.history ? { history: body.history } : {}), ...(body.study ? { study: body.study } : {}) }, controller.signal)); }
    finally { response.removeListener('close', closed); }
  }
}
