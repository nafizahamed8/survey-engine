import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateSkipRuleDto {
  @ApiProperty({
    example: 'cmxxo08kd00010mfuzeu73qva',
    description: 'ID of the source question where the rule triggers',
  })
  @IsString()
  @IsNotEmpty()
  fromQuestionId!: string;

  @ApiProperty({
    example: 'cmxxo08kd00030mfuzeu73qvc',
    description: 'ID of the target question to jump to when the answer matches',
  })
  @IsString()
  @IsNotEmpty()
  toQuestionId!: string;

  @ApiProperty({
    example: 'Yes',
    maxLength: 200,
    description: 'Exact answer value that triggers the skip rule',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  expectedAnswer!: string;
}
