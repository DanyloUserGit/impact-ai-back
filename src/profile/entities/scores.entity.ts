import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToOne } from 'typeorm';
import { Profile } from './profile.entity';

import type { ProfileSummary } from 'src/types/profile.interface';
import type { UniResults } from 'src/types/university.interface';

@Entity()
export class Scores {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'jsonb' })
  profileSummary: ProfileSummary;

  @Column({ type: 'jsonb' })
  universities: UniResults[];

  @Column({ type: 'jsonb' })
  countryMatches: Record<string, number>;

  @OneToOne(() => Profile, (profile) => profile.scores, {
    onDelete: 'CASCADE',
  })
  profile: Profile;
}
