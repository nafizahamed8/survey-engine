import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { SurveysModule } from './surveys/surveys.module.js';
import { QuestionsModule } from './questions/questions.module.js';

@Module({
  imports: [PrismaModule, SurveysModule, QuestionsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
