import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Grade } from './grade.entity';
import { AcademicAward } from './academic-award.entity';
import { Extracurricular } from './extracurricular.entity';

@Entity()
export class Profile {
  @PrimaryGeneratedColumn("uuid")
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
}
