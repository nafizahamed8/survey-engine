import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { EvaluateNextDto } from './dto/evaluate-next.dto.js';

@Injectable()
export class FlowService {
  constructor(private readonly prisma: PrismaService) {}

  async evaluateNext(surveyId: string, dto: EvaluateNextDto) {
    await this.ensureSurveyExists(surveyId);

    const currentQuestion = await this.prisma.question.findFirst({
      where: {
        id: dto.currentQuestionId,
        surveyId,
      },
    });

    if (!currentQuestion) {
      throw new BadRequestException(
        `Question "${dto.currentQuestionId}" does not belong to this survey`,
      );
    }

    const matchingRule = await this.prisma.skipRule.findFirst({
      where: {
        surveyId,
        fromQuestionId: currentQuestion.id,
        expectedAnswer: dto.answer,
      },
      include: {
        toQuestion: true,
      },
    });

    if (matchingRule) {
      return {
        finished: false,
        reason: 'SKIP_RULE' as const,
        nextQuestion: matchingRule.toQuestion,
      };
    }

    const nextSequential = await this.prisma.question.findFirst({
      where: {
        surveyId,
        order: { gt: currentQuestion.order },
      },
      orderBy: { order: 'asc' },
    });

    if (nextSequential) {
      return {
        finished: false,
        reason: 'SEQUENTIAL' as const,
        nextQuestion: nextSequential,
      };
    }

    return {
      finished: true,
      reason: 'END_OF_SURVEY' as const,
      nextQuestion: null,
    };
  }

  private async ensureSurveyExists(surveyId: string) {
    const survey = await this.prisma.survey.findUnique({
      where: { id: surveyId },
    });

    if (!survey) {
      throw new NotFoundException(`Survey with id "${surveyId}" not found`);
    }
  }
}
