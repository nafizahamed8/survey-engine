import { Body,Controller,Get,Param,Post } from '@nestjs/common';
import { CreateQuestionDto} from './dto/create-question.dto.js';
import { QuestionsService } from './questions.service.js';

@Controller('surveys/:surveyId/questions')
export class QuestionsController {
    constructor (private readonly questionsService:QuestionsService){}
    @Post()
  create(
    @Param('surveyId') surveyId: string,
    @Body() dto: CreateQuestionDto,
  ) {
    return this.questionsService.create(surveyId, dto);
  }
  @Get()
  findAll(@Param('surveyId') surveyId: string) {
    return this.questionsService.findAllBySurvey(surveyId);
  }
}
