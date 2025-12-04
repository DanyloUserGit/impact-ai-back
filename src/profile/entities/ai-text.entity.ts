import { Column, Entity, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Profile } from './profile.entity';
import type {
  StrongWeakSummary,
  ActionPlan,
} from 'src/types/profile.interface';

@Entity()
export class AIText {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  academicText: string;

  @Column()
  extraCurricularText: string;

  @Column()
  intellectualVitalityText: string;

  @Column({ type: 'jsonb' })
  strongWeakSummary: StrongWeakSummary;

  @Column({ type: 'jsonb' })
  actionPlan: ActionPlan[];

  @OneToOne(() => Profile, (profile) => profile.aiText, {
    onDelete: 'CASCADE',
  })
  profile: Profile;
}
