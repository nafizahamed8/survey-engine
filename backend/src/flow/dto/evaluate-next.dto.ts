import { IsNotEmpty,IsString,MaxLength } from "class-validator";

export class EvaluateNextDto{
    @IsString()
    @IsNotEmpty()
    currentQuestionId!: string;
    @IsString()
    @IsNotEmpty()
    @MaxLength(1000)
    answer!:string;
}