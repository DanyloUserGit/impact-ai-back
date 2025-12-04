import { Module } from '@nestjs/common';
import { ProfileModule } from './profile/profile.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProfileScoringModule } from './profile-scoring/profile-scoring.module';
import { ProfileAiModule } from './profile-ai/profile-ai.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST,
      port: (process.env.DB_PORT || 5432) as number,
      username: process.env.DB_USER,
      password: process.env.DB_PASS,
      database: process.env.DB_NAME,
      synchronize: true,
      autoLoadEntities: true,
    }),
    ProfileModule,
    ProfileScoringModule,
    ProfileAiModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
