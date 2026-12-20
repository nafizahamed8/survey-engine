import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { SkipRulesService } from './skip-rules.service.js';

describe('SkipRulesService', () => {
  let service: SkipRulesService;
  let mockPrisma: {
    survey: { findUnique: ReturnType<typeof vi.fn> };
    question: { findMany: ReturnType<typeof vi.fn> };
    skipRule: {
      findMany: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
    };
  };

  beforeEach(() => {
    mockPrisma = {
      survey: { findUnique: vi.fn() },
      question: { findMany: vi.fn() },
      skipRule: {
        findMany: vi.fn(),
        create: vi.fn(),
      },
    };

    service = new SkipRulesService(mockPrisma as unknown as PrismaService);
  });

  it('throws NotFoundException when survey does not exist', async () => {
    mockPrisma.survey.findUnique.mockResolvedValue(null);

    await expect(
      service.create('missing-survey', {
        fromQuestionId: 'q1',
        toQuestionId: 'q2',
        expectedAnswer: '1',
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('rejects a self-loop (Q1 -> Q1)', async () => {
    mockPrisma.survey.findUnique.mockResolvedValue({ id: 's1' });

    await expect(
      service.create('s1', {
        fromQuestionId: 'q1',
        toQuestionId: 'q1',
        expectedAnswer: '1',
      }),
    ).rejects.toThrow('A question cannot have a skip rule pointing to itself');

    expect(mockPrisma.skipRule.create).not.toHaveBeenCalled();
  });

  it('rejects when either question does not belong to the survey', async () => {
    mockPrisma.survey.findUnique.mockResolvedValue({ id: 's1' });
    mockPrisma.question.findMany.mockResolvedValue([{ id: 'q1' }]);

    await expect(
      service.create('s1', {
        fromQuestionId: 'q1',
        toQuestionId: 'foreign-q',
        expectedAnswer: '1',
      }),
    ).rejects.toThrow(
      'Both fromQuestionId and toQuestionId must belong to this survey',
    );
  });

  it('rejects a direct 2-hop cycle (Q1 -> Q2 exists, adding Q2 -> Q1)', async () => {
    mockPrisma.survey.findUnique.mockResolvedValue({ id: 's1' });
    mockPrisma.question.findMany.mockResolvedValue([{ id: 'q2' }, { id: 'q1' }]);
    mockPrisma.skipRule.findMany.mockResolvedValue([
      { fromQuestionId: 'q1', toQuestionId: 'q2' },
    ]);

    await expect(
      service.create('s1', {
        fromQuestionId: 'q2',
        toQuestionId: 'q1',
        expectedAnswer: 'No',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(mockPrisma.skipRule.create).not.toHaveBeenCalled();
  });

  it('rejects a 3-hop cycle (Q1 -> Q2 -> Q3 exists, adding Q3 -> Q1)', async () => {
    mockPrisma.survey.findUnique.mockResolvedValue({ id: 's1' });
    mockPrisma.question.findMany.mockResolvedValue([{ id: 'q3' }, { id: 'q1' }]);
    mockPrisma.skipRule.findMany.mockResolvedValue([
      { fromQuestionId: 'q1', toQuestionId: 'q2' },
      { fromQuestionId: 'q2', toQuestionId: 'q3' },
    ]);

    await expect(
      service.create('s1', {
        fromQuestionId: 'q3',
        toQuestionId: 'q1',
        expectedAnswer: 'Yes',
      }),
    ).rejects.toThrow('Adding this skip rule would create a circular loop');

    expect(mockPrisma.skipRule.create).not.toHaveBeenCalled();
  });

  it('allows a valid acyclic rule even in a converging diamond graph', async () => {
    mockPrisma.survey.findUnique.mockResolvedValue({ id: 's1' });
    mockPrisma.question.findMany.mockResolvedValue([{ id: 'q3' }, { id: 'q4' }]);
    mockPrisma.skipRule.findMany.mockResolvedValue([
      { fromQuestionId: 'q1', toQuestionId: 'q2' },
      { fromQuestionId: 'q1', toQuestionId: 'q3' },
      { fromQuestionId: 'q2', toQuestionId: 'q4' },
    ]);

    const createdRule = {
      id: 'rule-4',
      surveyId: 's1',
      fromQuestionId: 'q3',
      toQuestionId: 'q4',
      expectedAnswer: '5',
    };
    mockPrisma.skipRule.create.mockResolvedValue(createdRule);

    const result = await service.create('s1', {
      fromQuestionId: 'q3',
      toQuestionId: 'q4',
      expectedAnswer: '5',
    });

    expect(result).toEqual(createdRule);
    expect(mockPrisma.skipRule.create).toHaveBeenCalledWith({
      data: {
        surveyId: 's1',
        fromQuestionId: 'q3',
        toQuestionId: 'q4',
        expectedAnswer: '5',
      },
    });
  });
});
