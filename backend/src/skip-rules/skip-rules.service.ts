import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateSkipRuleDto } from './dto/create-skip-rule.dto.js';

@Injectable()
export class SkipRulesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(surveyId: string, dto: CreateSkipRuleDto) {
    await this.ensureSurveyExists(surveyId);

    if (dto.fromQuestionId === dto.toQuestionId) {
      throw new BadRequestException(
        'A question cannot have a skip rule pointing to itself',
      );
    }
    const questions = await this.prisma.question.findMany({
      where: {
        surveyId,
        id: { in: [dto.fromQuestionId, dto.toQuestionId] },
      },
      select: { id: true },
    });

    if (questions.length !== 2) {
      throw new BadRequestException(
        'Both fromQuestionId and toQuestionId must belong to this survey',
      );
    }
    const existingRules = await this.prisma.skipRule.findMany({
      where: { surveyId },
      select: { fromQuestionId: true, toQuestionId: true },
    });

    if (
      this.createsCycle(existingRules, dto.fromQuestionId, dto.toQuestionId)
    ) {
      throw new BadRequestException(
        'Adding this skip rule would create a circular loop',
      );
    }

    return this.prisma.skipRule.create({
      data: {
        surveyId,
        fromQuestionId: dto.fromQuestionId,
        toQuestionId: dto.toQuestionId,
        expectedAnswer: dto.expectedAnswer,
      },
    });
  }

  async findAllBySurvey(surveyId: string) {
    await this.ensureSurveyExists(surveyId);

    return this.prisma.skipRule.findMany({
      where: { surveyId },
    });
  }

  private createsCycle(
    existingRules: { fromQuestionId: string; toQuestionId: string }[],
    fromQuestionId: string,
    toQuestionId: string,
  ): boolean {
    const graph = new Map<string, string[]>();

    for (const rule of existingRules) {
      const neighbors = graph.get(rule.fromQuestionId) ?? [];
      neighbors.push(rule.toQuestionId);
      graph.set(rule.fromQuestionId, neighbors);
    }

    const visited = new Set<string>();

    const canReach = (current: string, target: string): boolean => {
      if (current === target) {
        return true;
      }
      if (visited.has(current)) {
        return false;
      }

      visited.add(current);

      const neighbors = graph.get(current) ?? [];
      for (const next of neighbors) {
        if (canReach(next, target)) {
          return true;
        }
      }

      return false;
    };

    return canReach(toQuestionId, fromQuestionId);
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
