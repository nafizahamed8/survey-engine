import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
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

export class CreateQuestionDto {
  @ApiProperty({
    example: 'Which feature do you use most?',
    maxLength: 500,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  text!: string;

  @ApiProperty({
    enum: QuestionType,
    example: QuestionType.MULTIPLE_CHOICE,
  })
  @IsEnum(QuestionType)
  type!: QuestionType;

  @ApiProperty({
    example: 2,
    minimum: 1,
  })
  @IsInt()
  @Min(1)
  order!: number;

  @ApiPropertyOptional({
    type: [String],
    example: ['Analytics', 'Skip Logic', 'Templates'],
    description: 'Required (at least 2 items) when type is MULTIPLE_CHOICE',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  options?: string[];
}
