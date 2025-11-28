import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { CreateProfileDto } from './dto/create-profile.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { Profile } from './entities/profile.entity';

@Injectable()
export class ProfileService {
  constructor(
    @InjectRepository(Profile)
    private profileRepository: Repository<Profile>,
  ) {}

  create(createProfileDto: CreateProfileDto) {
    const profile = this.profileRepository.create(createProfileDto);
    return this.profileRepository.save(profile);
  }

  findAll() {
    return this.profileRepository.find({
      relations: ['gpa', 'academicAwards', 'extracurriculars', 'scores'],
    });
  }

  findOne(id: string) {
    return this.profileRepository.findOne({
      where: { id },
      relations: ['gpa', 'academicAwards', 'extracurriculars', 'scores'],
    });
  }

  async search(query: string, limit: number) {
    const profiles = await this.profileRepository.find({
      where: [{ name: ILike(`%${query}%`) }, { surname: ILike(`%${query}%`) }],
      select: ['id', 'name', 'surname'],
      take: limit,
    });

    return profiles;
  }

  async update(id: string, updateProfileDto: Partial<UpdateProfileDto>) {
    await this.profileRepository.update(id, updateProfileDto);
    return this.findOne(id);
  }

  async remove(id: string) {
    const profile = await this.findOne(id);
    if (!profile) return new NotFoundException('Profile not found');
    return this.profileRepository.remove(profile);
  }
}
