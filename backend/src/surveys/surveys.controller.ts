import {Body, Controller, Get, Param, Post} from '@nestjs/common';
import { CreateSurveyDto } from './dto/create-survey.dto.js';
import { SurveysService } from './surveys.service.js';

@Controller('surveys')
export class SurveysController {
    constructor(private readonly surveysService: SurveysService) {}
    
    @Post()
    create (@Body() dto:CreateSurveyDto){
        return this.surveysService.create(dto);
    }

    @Get()
  findAll() {
    return this.surveysService.findAll();
  } 

  @Get(':id')
  findOne(@Param('id') id:string){
    return this.surveysService.findOne(id);
  }
  
    
}
