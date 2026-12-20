import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { FlowService } from './flow.service.js';

describe('FlowService', () => {
  let service: FlowService;
  let mockPrisma: {
    survey: { findUnique: ReturnType<typeof vi.fn> };
    question: { findFirst: ReturnType<typeof vi.fn> };
    skipRule: { findFirst: ReturnType<typeof vi.fn> };
  };

  beforeEach(() => {
    mockPrisma = {
      survey: { findUnique: vi.fn() },
      question: { findFirst: vi.fn() },
      skipRule: { findFirst: vi.fn() },
    };

    service = new FlowService(mockPrisma as unknown as PrismaService);
  });

  it('throws NotFoundException when survey does not exist', async () => {
    mockPrisma.survey.findUnique.mockResolvedValue(null);

    await expect(
      service.evaluateNext('fake-survey', {
        currentQuestionId: 'q1',
        answer: '1',
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('throws BadRequestException when currentQuestionId is not in the survey', async () => {
    mockPrisma.survey.findUnique.mockResolvedValue({ id: 's1' });
    mockPrisma.question.findFirst.mockResolvedValue(null);

    await expect(
      service.evaluateNext('s1', {
        currentQuestionId: 'fake-q',
        answer: '1',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('jumps to target question with reason SKIP_RULE when a rule matches', async () => {
    const q1 = { id: 'q1', surveyId: 's1', order: 1, text: 'Rate us' };
    const q3 = { id: 'q3', surveyId: 's1', order: 3, text: 'What can we improve?' };

    mockPrisma.survey.findUnique.mockResolvedValue({ id: 's1' });
    mockPrisma.question.findFirst.mockResolvedValueOnce(q1);
    mockPrisma.skipRule.findFirst.mockResolvedValue({
      id: 'r1',
      fromQuestionId: 'q1',
      toQuestionId: 'q3',
      expectedAnswer: '1',
      toQuestion: q3,
    });

    const result = await service.evaluateNext('s1', {
      currentQuestionId: 'q1',
      answer: '1',
    });

    expect(result).toEqual({
      finished: false,
      reason: 'SKIP_RULE',
      nextQuestion: q3,
    });
  });

  it('falls back to SEQUENTIAL next order when no skip rule matches', async () => {
    const q1 = { id: 'q1', surveyId: 's1', order: 1, text: 'Rate us' };
    const q2 = { id: 'q2', surveyId: 's1', order: 2, text: 'Favorite feature?' };

    mockPrisma.survey.findUnique.mockResolvedValue({ id: 's1' });
    mockPrisma.question.findFirst
      .mockResolvedValueOnce(q1)
      .mockResolvedValueOnce(q2);
    mockPrisma.skipRule.findFirst.mockResolvedValue(null);

    const result = await service.evaluateNext('s1', {
      currentQuestionId: 'q1',
      answer: '5',
    });

    expect(result).toEqual({
      finished: false,
      reason: 'SEQUENTIAL',
      nextQuestion: q2,
    });
  });

  it('returns finished: true and END_OF_SURVEY on the last question', async () => {
    const q3 = { id: 'q3', surveyId: 's1', order: 3, text: 'Final feedback' };

    mockPrisma.survey.findUnique.mockResolvedValue({ id: 's1' });
    mockPrisma.question.findFirst
      .mockResolvedValueOnce(q3)
      .mockResolvedValueOnce(null);
    mockPrisma.skipRule.findFirst.mockResolvedValue(null);

    const result = await service.evaluateNext('s1', {
      currentQuestionId: 'q3',
      answer: 'Great app',
    });

    expect(result).toEqual({
      finished: true,
      reason: 'END_OF_SURVEY',
      nextQuestion: null,
    });
  });
});
