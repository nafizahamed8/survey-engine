import { Controller,Body,HttpCode,HttpStatus,Param,Post} from '@nestjs/common';
import { EvaluateNextDto} from './dto/evaluate-next.dto.js';
import { FlowService } from './flow.service.js';

@Controller('surveys/:surveyId')
export class FlowController {
    constructor(private readonly flowService:FlowService){}

    @Post('next')
    @HttpCode(HttpStatus.OK)
    evaluateNext(
        @Param('surveyId') surveyId:string,
        @Body() dto:EvaluateNextDto,
    ){
        return this.flowService.evaluateNext(surveyId,dto);
    }
}
