import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { CreateProfileDto } from './dto/create-profile.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { Profile } from './entities/profile.entity';
import { UniResults } from 'src/types/university.interface';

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
  async findAllPaginated(page: number = 1, limit: number = 10) {
    const [profiles, total] = await this.profileRepository.findAndCount({
      relations: ['gpa', 'academicAwards', 'extracurriculars'],
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data: profiles,
      meta: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    };
  }
  async findAllPaginatedScores(page: number = 1, limit: number = 10) {
    const [profiles, total] = await this.profileRepository.findAndCount({
      relations: ['scores'],
      skip: (page - 1) * limit,
      take: limit,
      select: ['id', 'name', 'surname', 'scores'],
    });

    return {
      data: profiles,
      meta: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    };
  }

  findAll() {
    return this.profileRepository.find({
      relations: ['gpa', 'academicAwards', 'extracurriculars', 'scores'],
    });
  }

  findOne(id: string) {
    return this.profileRepository.findOne({
      where: { id },
      relations: ['gpa', 'academicAwards', 'extracurriculars'],
    });
  }
  async findOneScores(id: string) {
    const profile = await this.profileRepository.findOne({
      where: { id },
      relations: ['scores', 'countries', 'aiText'],
      select: ['id', 'name', 'surname', 'scores', 'countries', 'aiText'],
    });

    if (!profile?.scores?.universities) return profile;
    const grouped = profile.scores.universities.reduce(
      (acc, uni) => {
        const key = uni.classification as 'Dream' | 'Target' | 'Safety';
        if (!acc[key]) acc[key] = [];
        if (acc[key].length < 10) acc[key].push(uni); 
        return acc;
      },
      {} as Record<string, UniResults[]>,
    );

    profile.scores.universities = [
      ...(grouped.Dream ?? []),
      ...(grouped.Target ?? []),
      ...(grouped.Safety ?? []),
    ];

    return profile;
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
