import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Profile } from 'src/profile/entities/profile.entity';
import { University } from 'src/types/university.interface';
import {
  avg,
  clamp01,
  map0to100To1to6,
  parseSatMid,
} from 'src/utils/scoring.utils';
import { Repository } from 'typeorm';

@Injectable()
export class ProfileScoringService {
  constructor(
    @InjectRepository(Profile)
    private profileRepository: Repository<Profile>,
  ) {}

  async analyzeProfile(profileId: string, universities: University[]) {
    const profile = await this.profileRepository.findOne({
      where: { id: profileId },
      relations: ['gpa', 'academicAwards', 'extracurriculars'],
    });
    if (!profile) throw new NotFoundException('Profile not found');
    const academic100 = await this.computeAcademicScore(profileId);
    const ec100 = await this.computeExtracurricularScore(profileId);
    const iv100 = await this.computeIntellectualVitalityScore(profileId);

    const overallProfileScore = Math.round(
      academic100 * 0.5 + ec100 * 0.3 + iv100 * 0.2,
    );

    const academicRating = map0to100To1to6(academic100);
    const extracurricularRating = map0to100To1to6(ec100);
    const intellectualVitalityRating = map0to100To1to6(iv100);

    const uniResults = universities.map((u) =>
      this.computeUniversityMatch(profileId, u, {
        academic100,
        ec100,
        iv100,
      }),
    );

    const countryMatches = this.computeCountryMatches(profileId, uniResults);

    return {
      profileSummary: {
        academic100,
        ec100,
        iv100,
        academicRating,
        extracurricularRating,
        intellectualVitalityRating,
        overallProfileScore,
      },
      universities: uniResults,
      countryMatches,
    };
  }

  /* ------------------- COMPONENT SCORES ------------------- */

  private async computeAcademicScore(profileId: string): Promise<number> {
    const profile = await this.profileRepository.findOne({
      where: { id: profileId },
      relations: ['gpa', 'academicAwards', 'extracurriculars'],
    });
    if (!profile) throw new NotFoundException('Profile not found');
    const gpaScores = (profile.gpa || []).map((g) => g.score);
    const rawGpa = gpaScores.length ? avg(gpaScores) : 70;

    let satComponent = 0;
    if (profile.satScore && profile.satScore > 0) {
      satComponent = clamp01((profile.satScore - 400) / (1600 - 400)) * 100;
    }

    let langComponent = 0;

    if (profile.ieltsScore) {
      langComponent = clamp01(profile.ieltsScore / 9) * 100;
    }

    const testsScore =
      profile.satScore && profile.satScore > 0
        ? satComponent * 0.8 + langComponent * 0.2
        : langComponent;

    const rigorWeights = (profile.gpa || []).map((g) => {
      if (g.score >= 10) return 1.0;
      if (g.score >= 7) return 0.75;
      if (g.score >= 4) return 0.5;
      return 0.25;
    });
    const avgRigor = rigorWeights.length ? avg(rigorWeights) : 0.5;
    const rigorScore = avgRigor * 100;

    const awardScores = (profile.academicAwards || []).map((a) => {
      switch (a.level) {
        case 'international':
          return 100;
        case 'national':
          return 80;
        case 'regional':
          return 50;
        case 'city':
          return 30;
        default:
          return 10;
      }
    });
    const awardsScore = awardScores.length ? avg(awardScores) : 0;

    const academic100 =
      rawGpa * 0.4 + testsScore * 0.3 + rigorScore * 0.2 + awardsScore * 0.1;

    return Math.round(clamp01(academic100 / 100) * 100);
  }

  private async computeExtracurricularScore(
    profileId: string,
  ): Promise<number> {
    const profile = await this.profileRepository.findOne({
      where: { id: profileId },
      relations: ['gpa', 'academicAwards', 'extracurriculars'],
    });

    if (!profile) throw new NotFoundException('Profile not found');

    const extras = profile.extracurriculars || [];

    const levelWeights: Record<string, number> = {
      School: 0.2,
      City: 0.35,
      Region: 0.55,
      National: 0.75,
      International: 1.0,
    };

    const roleWeights: Record<string, number> = {
      Participant: 0.3,
      OneOfTheLeaders: 0.6,
      Founder: 1.0,
    };

    const regScores = extras.map((e) => {
      const levelScore = levelWeights[e.level] ?? 0.2;
      const roleScore = roleWeights[e.role] ?? 0.3;
      const baseScore = levelScore * 0.6 + roleScore * 0.4;
      return baseScore * 100; // 0–100
    });

    const regScore = regScores.length
      ? avg(regScores)
      : 10 * Math.min(extras.length, 1);

    return Math.round(clamp01(regScore / 100) * 100);
  }

  private async computeIntellectualVitalityScore(
    profileId: string,
  ): Promise<number> {
    const profile = await this.profileRepository.findOne({
      where: { id: profileId },
      relations: ['gpa', 'academicAwards', 'extracurriculars'],
    });
    if (!profile) throw new NotFoundException('Profile not found');

    const researchScoreFromAwards = (profile.academicAwards || []).some((a) =>
      /research|paper|science|olympiad|investigation/i.test(a.title || ''),
    )
      ? 80
      : 0;

    const projects = (profile.extracurriculars || []).filter((e) =>
      /founder|project|startup|research|hackathon|lab/i.test(e.title || ''),
    );
    const projectsScore =
      projects.length > 0 ? Math.min(100, 40 + projects.length * 20) : 10;

    const learningScore =
      /coursera|edx|udemy|online course|self-learn|khan/i.test(
        (profile as any).motivationText || '',
      )
        ? 70
        : 20;

    const text = ((profile as any).motivationText || '').trim();
    const len = text.length;
    let textScore = 0;
    if (len > 800) textScore = 95;
    else if (len > 400) textScore = 75;
    else if (len > 200) textScore = 50;
    else if (len > 80) textScore = 25;
    else textScore = 5;

    if (/github|publication|paper|experiment|prototype|patent/i.test(text))
      textScore = Math.min(100, textScore + 20);

    const iv100 =
      researchScoreFromAwards * 0.35 +
      projectsScore * 0.3 +
      learningScore * 0.2 +
      textScore * 0.15;

    return Math.round(clamp01(iv100 / 100) * 100);
  }

  /* ------------------- UNIVERSITY MATCH ------------------- */

  private async computeUniversityMatch(
    profileId: string,
    uni: University,
    components: { academic100: number; ec100: number; iv100: number },
  ) {
    const profile = await this.profileRepository.findOne({
      where: { id: profileId },
      relations: ['gpa', 'academicAwards', 'extracurriculars'],
    });
    if (!profile) throw new NotFoundException('Profile not found');

    const AcadFit = this.computeAcademicFitForUniversity(
      uni,
      components.academic100,
    );
    const ECFit = this.computeECFitForUniversity(uni, components.ec100);
    const IVFit = this.computeIVFitForUniversity(uni, components.iv100);
    const ExamsFit = await this.computeExamsFit(profileId, uni);
    const FinFit = await this.computeFinancialFit(profileId, uni);
    const CountryFit = await this.computeCountryFit(profileId, uni);

    // --- FIX: only IELTS, no TOEFL ---
    let adjustedExamsFit = ExamsFit;

    if (
      uni.ieltsMin &&
      profile.ieltsScore &&
      profile.ieltsScore < uni.ieltsMin
    ) {
      adjustedExamsFit = Math.min(adjustedExamsFit, 20);
    }

    // ----------------------------------

    const coa = this.estimateCOA(uni);

    const matchScore =
      0.4 * AcadFit +
      0.2 * ECFit +
      0.1 * IVFit +
      0.1 * adjustedExamsFit +
      0.1 * FinFit +
      0.1 * CountryFit;

    const criticals = [AcadFit, adjustedExamsFit, FinFit];
    if (criticals.some((c) => c < 10)) {
      const capped = Math.min(matchScore, 30);
      return {
        university: uni,
        fits: {
          AcadFit,
          ECFit,
          IVFit,
          ExamsFit: adjustedExamsFit,
          FinFit,
          CountryFit,
        },
        matchScore: Math.round(capped),
        rawMatchScore: Math.round(matchScore),
        classification: this.classifyMatch(Math.round(capped)),
        financialAid: await this.estimateFinancialAid(profileId, uni),
        coa: Math.round(coa),
      };
    }

    return {
      university: uni,
      fits: {
        AcadFit,
        ECFit,
        IVFit,
        ExamsFit: adjustedExamsFit,
        FinFit,
        CountryFit,
      },
      matchScore: Math.round(matchScore),
      rawMatchScore: Math.round(matchScore),
      classification: this.classifyMatch(Math.round(matchScore)),
      financialAid: await this.estimateFinancialAid(profileId, uni),
      coa: Math.round(coa),
    };
  }

  private classifyMatch(matchPct: number) {
    if (matchPct >= 70) return 'Safety';
    if (matchPct >= 40) return 'Target';
    if (matchPct >= 15) return 'Dream';
    return 'Ultra Reach';
  }

  private computeAcademicFitForUniversity(
    uni: University,
    academic100: number,
  ) {
    let expectedAcademic = 60;

    const satMid = parseSatMid(uni);
    if (satMid) {
      expectedAcademic = clamp01((satMid - 1200) / (1580 - 1200)) * 50 + 50;
    } else if (uni.worldRankQS) {
      expectedAcademic = clamp01(1 - uni.worldRankQS / 200) * 30 + 60;
    } else if (typeof uni.acceptanceRatePct === 'number') {
      expectedAcademic = clamp01(1 - uni.acceptanceRatePct / 100) * 40 + 50;
    }

    const diff = Math.abs(academic100 - expectedAcademic);
    return Math.round(Math.max(0, 100 - diff * 1.5));
  }

  private computeECFitForUniversity(uni: University, ec100: number) {
    const programBonus =
      uni.programDifficulty === 'high'
        ? 1.05
        : uni.programDifficulty === 'low'
          ? 0.95
          : 1.0;
    return Math.round(clamp01((ec100 / 100) * programBonus) * 100);
  }

  private computeIVFitForUniversity(uni: University, iv100: number) {
    const multiplier = uni.worldRankQS && uni.worldRankQS < 100 ? 1.05 : 1.0;
    return Math.round(clamp01(iv100 / 100) * 100 * multiplier);
  }

  private async computeExamsFit(profileId: string, uni: University) {
    const scores: number[] = [];
    const profile = await this.profileRepository.findOne({
      where: { id: profileId },
      relations: ['gpa', 'academicAwards', 'extracurriculars'],
    });
    if (!profile) throw new NotFoundException('Profile not found');

    const satMid = parseSatMid(uni);

    if (satMid && profile.satScore) {
      const closeness = clamp01(1 - Math.abs(profile.satScore - satMid) / 400);
      scores.push(closeness * 100);
    } else if (satMid && !profile.satScore) {
      scores.push(30);
    }

    if (uni.ieltsMin) {
      if (profile.ieltsScore) {
        const closeness = clamp01(profile.ieltsScore / uni.ieltsMin);
        scores.push(Math.min(100, closeness * 100));
      } else {
        scores.push(10);
      }
    }

    return scores.length ? Math.round(avg(scores)) : 50;
  }

  private estimateCOA(uni: University) {
    const tuition = uni.tuitionUSDPerYear ?? 30000;
    const factor = uni.typicalCOAFactor ?? 1.4;
    return tuition * factor;
  }

  private async computeFinancialFit(profileId: string, uni: University) {
    const profile = await this.profileRepository.findOne({
      where: { id: profileId },
      relations: ['gpa', 'academicAwards', 'extracurriculars'],
    });
    if (!profile) throw new NotFoundException('Profile not found');
    const coa = this.estimateCOA(uni);
    const ratio = clamp01((profile.budget ?? 0) / coa);

    let baseFit = ratio * 100;

    if (uni.maxFinancialAidUSD && uni.maxFinancialAidUSD > 0) {
      baseFit = Math.min(100, baseFit + 20);
    }

    if (
      (profile.budget ?? 0) < coa * 0.25 &&
      (!uni.maxFinancialAidUSD || uni.maxFinancialAidUSD < coa * 0.2)
    ) {
      baseFit = Math.min(baseFit, 10);
    }

    return Math.round(baseFit);
  }

  private async computeCountryFit(profileId: string, uni: University) {
    const profile = await this.profileRepository.findOne({
      where: { id: profileId },
      relations: ['gpa', 'academicAwards', 'extracurriculars'],
    });
    if (!profile) throw new NotFoundException('Profile not found');

    const prefScore = profile.targetCountries?.includes(uni.country) ? 100 : 40;

    let langBoost = 0;
    if (uni.ieltsMin && profile.ieltsScore) {
      langBoost = 10;
    }

    let careerBoost = 0;
    if (
      profile.targetMajors &&
      profile.targetMajors.some((m) => /cs|computer|engineering/i.test(m)) &&
      /United States|USA|US/.test(uni.country)
    ) {
      careerBoost = 8;
    }

    const fit = prefScore * 0.7 + langBoost * 0.2 + careerBoost * 0.1;

    return Math.round(Math.min(100, fit));
  }

  /* ------------------- COUNTRY AGGREGATION ------------------- */

  private async computeCountryMatches(profileId: string, uniResults: any[]) {
    const profile = await this.profileRepository.findOne({
      where: { id: profileId },
      relations: ['gpa', 'academicAwards', 'extracurriculars'],
    });
    if (!profile) throw new NotFoundException('Profile not found');
    const byCountry = new Map<string, any[]>();

    for (const r of uniResults) {
      if (!r || !r.university) continue; // пропускаємо зламані записи
      const country = r.university.country ?? 'Unknown';
      if (!byCountry.has(country)) byCountry.set(country, []);
      byCountry.get(country)!.push(r);
    }

    const result: Record<string, number> = {};

    for (const [country, arr] of byCountry.entries()) {
      arr.sort((a, b) => b.rawMatchScore - a.rawMatchScore);
      const topN = arr.slice(0, Math.min(5, arr.length));
      const bestUnisFit = avg(topN.map((t) => t.rawMatchScore || 0));

      const avgCoa = avg(
        arr.map((a) => a.coa || this.estimateCOA(a.university)),
      );
      const budgetCountryFit = Math.round(
        clamp01(profile.budget / avgCoa) * 100,
      );

      const preferenceFit = profile.targetCountries?.includes(country)
        ? 100
        : 40;

      const countryMatch = Math.round(
        0.5 * bestUnisFit + 0.25 * budgetCountryFit + 0.25 * preferenceFit,
      );

      result[country] = countryMatch;
    }

    return result;
  }

  /* ------------------- FINANCIAL AID ------------------- */

  private async estimateFinancialAid(profileId: string, uni: University) {
    const profile = await this.profileRepository.findOne({
      where: { id: profileId },
      relations: ['gpa', 'academicAwards', 'extracurriculars'],
    });
    if (!profile) throw new NotFoundException('Profile not found');
    const coa = this.estimateCOA(uni);
    const budget = profile.budget;
    const academicStrength = await this.computeAcademicScore(profileId);
    const maxAid = uni.maxFinancialAidUSD ?? 0;

    let status = 'Possible but uncertain';

    if (uni.fullGrantAvailable) {
      status =
        academicStrength >= 70
          ? 'High chance of significant aid'
          : 'Possible but competitive for full grant';
    } else if (maxAid >= coa * 0.8) {
      status =
        academicStrength >= 75
          ? 'High chance of significant aid'
          : 'Likely partial aid';
    } else if (maxAid >= coa * 0.3) {
      status =
        academicStrength >= 60
          ? 'Likely partial aid'
          : 'Possible but uncertain';
    } else {
      if (budget >= coa) status = 'Not necessary (budget covers COA)';
      else status = 'Unlikely';
    }

    const typicalRanges = maxAid
      ? [
          `Typical scholarships up to $${Math.round(maxAid).toLocaleString()}/year`,
        ]
      : ['Typical scholarships: limited or none'];

    const coversTuitionOnly =
      maxAid > 0 && maxAid < (uni.tuitionUSDPerYear ?? coa);

    const notes = coversTuitionOnly
      ? 'Aid often covers tuition partially; living costs may remain on student.'
      : 'Aid may cover full COA for top profiles if available.';

    return { status, typicalRanges, notes };
  }
}
