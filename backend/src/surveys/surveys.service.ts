import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateSurveyDto } from './dto/create-survey.dto.js';

@Injectable()
export class SurveysService {
    constructor(private readonly prisma: PrismaService){}
    
    create(dto: CreateSurveyDto) {
    return this.prisma.survey.create({
      data: {
        title: dto.title,
        description: dto.description,
      },
    });
  }

    findAll() {
    return this.prisma.survey.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        questions: true,
        skipRules: true,
      },
    });
  }
  async findOne(id:string){
    const survey= await this.prisma.survey.findUnique({
      where:{id},
      include:{
        questions:{
          orderBy:{order:'asc'},
        },
        skipRules:true,
      }
    })
    if (!survey) {
      throw new NotFoundException(`Survey with id "${id}" not found`);
    }

    return survey;
  }
    
}

