import {
  IsString,
  IsNumber,
  IsArray,
  IsBoolean,
  IsOptional,
} from 'class-validator';

export class GradeDto {
  @IsNumber()
  year: number;

  @IsNumber()
  score: number;
}

export class AcademicAwardDto {
  @IsString()
  title: string;

  @IsString()
  subject: string;

  @IsString()
  level: string;

  @IsString()
  role: string;
}

export class ExtracurricularDto {
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  context?: string;

  @IsString()
  level: string;

  @IsString()
  role: string;
}

export class CreateProfileDto {
  @IsString()
  name: string;

  @IsString()
  surname: string;

  @IsString()
  citizenship: string;

  @IsNumber()
  budget: number;

  @IsArray()
  targetMajors: string[];

  @IsArray()
  targetCountries: string[];

  @IsArray()
  dreamUniversities: string[];

  @IsString()
  highSchool: string;

  @IsNumber()
  gradeLevel: number;

  @IsNumber()
  yearsOfStudy: number;

  @IsArray()
  gpa: GradeDto[];

  @IsOptional()
  @IsNumber()
  satScore?: number;

  @IsOptional()
  @IsNumber()
  ieltsScore?: number;

  @IsBoolean()
  isSatMock: boolean;

  @IsBoolean()
  isIeltsMock: boolean;

  @IsArray()
  academicAwards: AcademicAwardDto[];

  @IsArray()
  extracurriculars: ExtracurricularDto[];
}
