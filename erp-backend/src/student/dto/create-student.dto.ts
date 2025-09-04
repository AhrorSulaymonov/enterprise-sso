import {
  IsString,
  IsEmail,
  IsDateString,
  IsOptional,
  IsUUID,
  IsNumber,
  Min,
  Max,
} from 'class-validator';

export class CreateStudentDto {
  @IsUUID()
  userId: string;

  @IsOptional()
  @IsString()
  studentId?: string;

  @IsString()
  firstName: string;

  @IsString()
  lastName: string;

  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsDateString()
  dateOfBirth: string;

  @IsDateString()
  enrollmentDate: string;

  @IsOptional()
  @IsDateString()
  graduationDate?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(4)
  gpa?: number;
}
