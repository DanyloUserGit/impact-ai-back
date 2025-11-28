import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { Profile } from './profile.entity';

@Entity()
export class AcademicAward {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column()
  subject: string;

  @Column()
  level: string;

  @Column()
  role: string;

  @ManyToOne(() => Profile, (profile) => profile.academicAwards, {
    onDelete: 'CASCADE',
  })
  profile: Profile;
}
