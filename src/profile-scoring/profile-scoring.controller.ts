import { Controller, Param, Post } from '@nestjs/common';
import { ProfileScoringCrudService } from './profile-scoring-crud.service';

@Controller('profile-scoring')
export class ProfileScoringController {
  constructor(
    private readonly profileScoringCrudService: ProfileScoringCrudService,
  ) {}

  @Post(':id')
  async generateScore(@Param('id') id:string){
    return await this.profileScoringCrudService.generateScores(id)
  }
}
