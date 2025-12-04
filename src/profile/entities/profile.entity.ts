import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { Grade } from './grade.entity';
import { AcademicAward } from './academic-award.entity';
import { Extracurricular } from './extracurricular.entity';
import { Scores } from './scores.entity';
import { Country } from './country.entity';
import { AIText } from './ai-text.entity';

@Entity()
export class Profile {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column()
  surname: string;

  @Column()
  citizenship: string;

  @Column()
  budget: number;

  @Column('text', { array: true })
  targetMajors: string[];

  @Column('text', { array: true })
  targetCountries: string[];

  @Column('text', { array: true })
  dreamUniversities: string[];

  @Column()
  highSchool: string;

  @Column()
  gradeLevel: number;

  @Column()
  yearsOfStudy: number;

  // One-to-Many
  @OneToMany(() => Grade, (grade) => grade.profile, { cascade: true })
  gpa: Grade[];

  @OneToMany(() => Country, (country) => country.profile, { cascade: true })
  countries: Country[];

  @Column({ type: 'float', nullable: true })
  satScore: number | null;

  @Column({ type: 'float', nullable: true })
  ieltsScore: number | null;

  @Column()
  isSatMock: boolean;

  @Column()
  isIeltsMock: boolean;

  @OneToMany(() => AcademicAward, (award) => award.profile, { cascade: true })
  academicAwards: AcademicAward[];

  @OneToMany(() => Extracurricular, (extra) => extra.profile, { cascade: true })
  extracurriculars: Extracurricular[];

  @OneToOne(() => AIText, (aiText) => aiText.profile, { cascade: true })
  @JoinColumn()
  aiText: AIText;

  @OneToOne(() => Scores, (scores) => scores.profile, { cascade: true })
  @JoinColumn()
  scores: Scores;
}
