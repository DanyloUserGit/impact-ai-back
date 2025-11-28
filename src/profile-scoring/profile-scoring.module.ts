import { Module } from '@nestjs/common';
import { ProfileScoringService } from './profile-scoring.service';
import { ProfileScoringController } from './profile-scoring.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Profile } from 'src/profile/entities/profile.entity';
import { Grade } from 'src/profile/entities/grade.entity';
import { AcademicAward } from 'src/profile/entities/academic-award.entity';
import { Extracurricular } from 'src/profile/entities/extracurricular.entity';
import { Scores } from 'src/profile/entities/scores.entity';
import { ProfileScoringCrudService } from './profile-scoring-crud.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Profile,
      Grade,
      AcademicAward,
      Extracurricular,
      Scores,
    ]),
  ],
  providers: [ProfileScoringService, ProfileScoringCrudService],
  controllers: [ProfileScoringController],
})
export class ProfileScoringModule {}
