import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ProfileAiService } from 'src/profile-ai/profile-ai.service';
import { Profile } from 'src/profile/entities/profile.entity';
import { Scores } from 'src/profile/entities/scores.entity';
import { loadUniversities } from 'src/utils/read-csv.utils';
import { Repository } from 'typeorm';
import { ProfileScoringService } from './profile-scoring.service';

@Injectable()
export class ProfileScoringCrudService {
  constructor(
    @InjectRepository(Profile)
    private profileRepository: Repository<Profile>,
    @InjectRepository(Scores)
    private scoresRepository: Repository<Scores>,
    private readonly profileScoringService: ProfileScoringService,
    private readonly profileAIService: ProfileAiService,
  ) {}
  async generateScores(id: string) {
    try {
      const unis = await loadUniversities();
      const rawScores = await this.profileScoringService.analyzeProfile(
        id,
        unis,
      );

      const universities = await Promise.all(rawScores.universities);
      const countryMatches = await rawScores.countryMatches;

      const scoreEntity = this.scoresRepository.create({
        profileSummary: rawScores.profileSummary,
        universities,
        countryMatches,
        profile: { id },
      });

      await this.scoresRepository.save(scoreEntity);
      await this.profileAIService.generateAIData(id);
      return this.profileRepository.findOne({
        where: { id },
        relations: ['gpa', 'academicAwards', 'extracurriculars', 'scores'],
      });
    } catch (error) {
      throw new InternalServerErrorException(error);
    }
  }
  async regenerateScores(id: string) {
    try {
      const unis = await loadUniversities();
      const rawScores = await this.profileScoringService.analyzeProfile(
        id,
        unis,
      );

      const universities = await Promise.all(rawScores.universities);
      const countryMatches = await rawScores.countryMatches;

      const profile = await this.profileRepository.findOne({
        where: { id },
        relations: ['scores'],
      });

      if (!profile) throw new NotFoundException('Profile not found');

      let scores = profile.scores;

      if (scores) {
        scores.profileSummary = rawScores.profileSummary;
        scores.universities = universities;
        scores.countryMatches = countryMatches;

        await this.scoresRepository.save(scores);
      } else {
        scores = this.scoresRepository.create({
          profileSummary: rawScores.profileSummary,
          universities,
          countryMatches,
          profile,
        });

        await this.scoresRepository.save(scores);

        profile.scores = scores;
        await this.profileRepository.save(profile);
      }

      return this.profileRepository.findOne({
        where: { id },
        relations: ['gpa', 'academicAwards', 'extracurriculars', 'scores'],
      });
    } catch (error) {
      throw new InternalServerErrorException(error);
    }
  }
}
