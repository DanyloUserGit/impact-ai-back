import * as fs from 'fs/promises';
import { parse } from 'csv-parse/sync';
import { University } from 'src/types/university.interface';


export async function loadUniversities(): Promise<University[]> {
  const csvPath = './uni_base/uni_base.csv';

  const fileContent = await fs.readFile(csvPath, 'utf8');

  const records = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true
  });

  return records.map((row: any): University => {
    const {
      'Університет': name,
      'Країна': country,
      'Місто': city,
      'Вартість Навчання (USD/рік)': tuition,
      'Відсоток Вступу': accRate,
      'Максимальна Фінансова Допомога': maxAid,
      'Чи надається повний грант (квитки, проживання, навчання, харчування)': fullGrant,
      'Делайн Першої Подачі': deadline1,
      'Делайн Другої Подачі': deadline2,
      'TOEFL/IELTS': tests,
      'SAT (middle 50%)': satRange,
      'Ессе': essay,
      'Рекомендаційні письма': recLetters,
      'Вартість подачі документів': appFee,
      'Платформа для подачі документів': platform,
      'Рейтинг в Країні': countryRank,
      'Рейтинг у Світі (QS)': worldRank,
      'Додаткові Коментарі': comments
    } = row;

    let toeflMin: number | null = null;
    let ieltsMin: number | null = null;
    if (tests && typeof tests === 'string') {
      const parts = tests.split('/');
      if (parts[0]) toeflMin = parseFloat(parts[0]);
      if (parts[1]) ieltsMin = parseFloat(parts[1]);
    }

    let satMidLower: number | null = null;
    let satMidUpper: number | null = null;
    if (satRange && typeof satRange === 'string') {
      const normalized = satRange.replace('–', '-');
      const [low, high] = normalized.split('-');
      satMidLower = low ? parseInt(low.trim(), 10) : null;
      satMidUpper = high ? parseInt(high.trim(), 10) : null;
    }

    return {
      name,
      country,
      city,
      tuitionUSDPerYear: parseNumber(tuition) || undefined,
      acceptanceRatePct: parseNumber(accRate) || undefined,
      maxFinancialAidUSD: parseNumber(maxAid),
      fullGrantAvailable: parseBoolean(fullGrant),
      deadline1,
      deadline2,
      toeflMin,
      ieltsMin,
      satMidLower,
      satMidUpper,
      essayRequired: parseBoolean(essay),
      recLettersRequired: parseNumber(recLetters),
      applicationFeeUSD: parseNumber(appFee),
      platform,
      countryRank: parseNumber(countryRank),
      worldRankQS: parseNumber(worldRank),
      programDifficulty: 'medium',
      typicalCOAFactor: 1.8 
    };
  });
}


function parseNumber(value: any): number | null {
  if (!value) return null;
  const num = parseFloat(
    String(value).replace('$', '').replace(',', '').trim()
  );
  return isNaN(num) ? null : num;
}

function parseBoolean(value: any): boolean {
  if (!value) return false;
  const v = String(value).toLowerCase();
  return ['yes', 'так', 'true', 'y', '1'].includes(v);
}
