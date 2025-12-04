import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AcademicAward } from 'src/profile/entities/academic-award.entity';
import { AIText } from 'src/profile/entities/ai-text.entity';
import { Extracurricular } from 'src/profile/entities/extracurricular.entity';
import { Grade } from 'src/profile/entities/grade.entity';
import { Profile } from 'src/profile/entities/profile.entity';
import { Scores } from 'src/profile/entities/scores.entity';
import { ProfileAiController } from './profile-ai.controller';
import { ProfileAiService } from './profile-ai.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Profile,
      Grade,
      AcademicAward,
      Extracurricular,
      Scores,
      AIText,
    ]),
  ],
  providers: [ProfileAiService],
  controllers: [ProfileAiController],
  exports: [ProfileAiService],
})
export class ProfileAiModule {}
