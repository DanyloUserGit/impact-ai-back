import { Controller, Param, Post } from '@nestjs/common';
import { ProfileAiService } from './profile-ai.service';

@Controller('profile-ai')
export class ProfileAiController {
  constructor(private readonly profileAiService: ProfileAiService) {}

  @Post(':id')
  async generateAIData(@Param('id') id: string) {
    return await this.profileAiService.generateAIData(id);
  }
}
