import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { Profile } from './profile.entity';

@Entity()
export class Grade {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  year: number;

  @Column('float')
  score: number;

  @ManyToOne(() => Profile, (profile) => profile.gpa, { onDelete: 'CASCADE' })
  profile: Profile;
}
