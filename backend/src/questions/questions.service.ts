import { BadRequestException,Injectable,NotFoundException } from '@nestjs/common';
import { QuestionType } from '../generated/prisma/enums.js';
import { PrismaService} from '../prisma/prisma.service.js';
import { CreateQuestionDto } from './dto/create-question.dto.js';


@Injectable()
export class QuestionsService {
    constructor(private readonly prisma:PrismaService){}

    async create(surveyId: string, dto: CreateQuestionDto) {
    await this.ensureSurveyExists(surveyId);

    if (
      dto.type === QuestionType.MULTIPLE_CHOICE &&
      (!dto.options || dto.options.length < 2)
    ) {
      throw new BadRequestException(
        'MULTIPLE_CHOICE questions require at least 2 options',
      );
    }
    return this.prisma.question.create({
      data: {
        surveyId,
        text: dto.text,
        type: dto.type,
        order: dto.order,
        options: dto.options,
      },
    });
  }
  async findAllBySurvey(surveyId: string) {
    await this.ensureSurveyExists(surveyId);

    return this.prisma.question.findMany({
      where: { surveyId },
      orderBy: { order: 'asc' },
    });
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
