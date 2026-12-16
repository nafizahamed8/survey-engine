import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CreateSkipRuleDto } from './dto/create-skip-rule.dto.js';
import { SkipRulesService } from './skip-rules.service.js';

@Controller('surveys/:surveyId/skip-rules')
export class SkipRulesController {
  constructor(private readonly skipRulesService: SkipRulesService) {}

  @Post()
  create(
    @Param('surveyId') surveyId: string,
    @Body() dto: CreateSkipRuleDto,
  ) {
    return this.skipRulesService.create(surveyId, dto);
  }

  @Get()
  findAll(@Param('surveyId') surveyId: string) {
    return this.skipRulesService.findAllBySurvey(surveyId);
  }
}
