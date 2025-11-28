import { Module } from '@nestjs/common';
import { ProfileScoringService } from './profile-scoring.service';
import { ProfileScoringController } from './profile-scoring.controller';

@Module({
  providers: [ProfileScoringService],
  controllers: [ProfileScoringController]
})
export class ProfileScoringModule {}
