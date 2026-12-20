import {  IsNotEmpty, IsString, MaxLength } from "class-validator";
import { ApiProperty } from '@nestjs/swagger';


export class CreateSkipRuleDto {
    @IsString()
    @IsNotEmpty()
    fromQuestionId!:string;

    @IsString()
  @IsNotEmpty()
  toQuestionId!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  expectedAnswer!: string;
}