import {
    IsArray,
    IsEnum,
    IsInt,
    IsNotEmpty,
    IsOptional,
    IsString,
    MaxLength,
    Min,
} from 'class-validator';

import { QuestionType } from '../../generated/prisma/enums.js';

export class CreateQuestionDto{
    @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  text!: string;

  @IsEnum(QuestionType)
  type!:QuestionType;

  @IsInt()
  @Min(1)
  order!: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  options?: string[];
}