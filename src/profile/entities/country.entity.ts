import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { Profile } from './profile.entity';

@Entity()
export class Country {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column('float')
  percent: number;

  @Column('float')
  exams: number;

  @Column('float')
  budget: number;

  @Column('float')
  academic: number;

  @Column('float')
  extracurricular: number;

  @Column('float')
  iv: number;

  @ManyToOne(() => Profile, (profile) => profile.countries, {
    onDelete: 'CASCADE',
  })
  profile: Profile;
}
