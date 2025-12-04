export interface AcademicAward {
  id: number;
  title: string;
  subject: string;
  level: string;
  role: string;
}
export interface Extracurricular {
  id: number;
  title: string;
  context?: string;
  level: string;
  role: string;
}
export interface Grade {
  year: number;
  score: number;
}
export interface ProfileSummary {
  academic100: number;
  ec100: number;
  iv100: number;
  academicRating: number;
  extracurricularRating: number;
  intellectualVitalityRating: number;
  overallProfileScore: number;
}
export interface Profile {
  name: string;
  surname: string;
  citizenship: string;
  budget: number;
  targetMajors: string[];
  targetCountries: string[];
  dreamUniversities: string[];
  highSchool: string;
  gradeLevel: number;
  yearsOfStudy: number;
  gpa: Grade[];
  satScore: number | null;
  ieltsScore: number | null;
  isSatMock: boolean;
  isIeltsMock: boolean;
  academicAwards?: AcademicAward[];
  extracurriculars?: Extracurricular[];
}
export type CountryName =
  | 'США'
  | 'Великобританія'
  | 'Нідерланди'
  | 'Ірландія'
  | 'Канада';
export interface StrongWeakSummary {
  strong: string[];
  weak: string[];
  summary: string;
}
export type PlanType = 'Позанавчальна' | 'Тести' | 'Вступ' | 'Дослідження';
export type DeadlineType = 'Весна' | 'Літо' | 'Осінь' | 'Зима';
export interface Plan {
  text: string;
  type: PlanType;
  deadline:string;
}
export interface ActionPlan {
  year: number;
  plan: Plan[];
  progress: number;
  isCurrent?: boolean;
}
