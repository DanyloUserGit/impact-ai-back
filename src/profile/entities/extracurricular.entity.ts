import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { Profile } from './profile.entity';

@Entity()
export class Extracurricular {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column({ nullable: true })
  context: string;

  @Column()
  level: string;

  @Column()
  role: string;

  @ManyToOne(() => Profile, (profile) => profile.extracurriculars, {
    onDelete: 'CASCADE',
  })
  profile: Profile;
}
