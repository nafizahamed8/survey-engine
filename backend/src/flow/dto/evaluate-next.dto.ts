import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class EvaluateNextDto {
  @ApiProperty({
    example: 'cmxnpk6zt0000j5ew6fjznqur',
    description: 'ID of the question the respondent just answered',
  })
  @IsString()
  @IsNotEmpty()
  currentQuestionId!: string;

  @ApiProperty({
    example: '1',
    maxLength: 1000,
    description: 'Answer submitted by the respondent',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  answer!: string;
}
