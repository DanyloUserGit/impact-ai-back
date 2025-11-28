import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AcademicAward } from './entities/academic-award.entity';
import { Extracurricular } from './entities/extracurricular.entity';
import { Grade } from './entities/grade.entity';
import { Profile } from './entities/profile.entity';
import { ProfileController } from './profile.controller';
import { ProfileService } from './profile.service';
import { Scores } from './entities/scores.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Profile, Grade, AcademicAward, Extracurricular, Scores]),
  ],
  providers: [ProfileService],
  controllers: [ProfileController],
})
export class ProfileModule {}
