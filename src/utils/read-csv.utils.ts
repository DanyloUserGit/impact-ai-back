import { parse } from 'csv-parse/sync';
import * as fs from 'fs/promises';
import { University } from 'src/types/university.interface';

const EXCHANGE_RATES = {
  USD: 1,
  EUR: 1.1,
  GBP: 1.25,
  CAD: 0.75,
};
function parseTuition(raw: any): number | null {
  if (!raw) return null;

  let value = String(raw)
    .replace(/[\~≈]/g, '') // прибрати ~, ≈
    .trim();

  // Визначаємо валюту
  let currency: keyof typeof EXCHANGE_RATES = 'USD';

  if (/cad/i.test(value)) currency = 'CAD';
  else if (/£/.test(value)) currency = 'GBP';
  else if (/€/.test(value)) currency = 'EUR';
  else if (/\$/.test(value)) currency = 'USD';

  // Прибрати валютні символи
  value = value
    .replace(/cad/gi, '')
    .replace(/usd/gi, '')
    .replace(/[$€£]/g, '')
    .trim();

  // Замінюємо "–" на "-"
  value = value.replace(/–/g, '-');

  const parts = value.split('-');

  // Беремо середнє якщо діапазон
  const nums = parts
    .map((v) =>
      parseFloat(
        v
          .replace(/\s/g, '') // прибрати пробіли всередині числа (22 500)
          .replace(',', '.'), // якщо кома замість крапки
      ),
    )
    .filter((n) => !isNaN(n));

  if (nums.length === 0) return null;

  const avg = nums.length === 1 ? nums[0] : (nums[0] + nums[1]) / 2;

  return Math.round(avg * EXCHANGE_RATES[currency]);
}
function parseFinancialAid(raw: any): number | null {
  if (!raw) return null;

  let value = String(raw).trim().toLowerCase();

  // Випадки коли aid немає
  if (
    value === 'ні' ||
    value === '-' ||
    value === 'no' ||
    value.includes('немає') ||
    value === ''
  ) {
    return null;
  }

  // Визначаємо валюту
  let currency: keyof typeof EXCHANGE_RATES = 'USD';

  if (value.includes('cad')) currency = 'CAD';
  else if (value.includes('£')) currency = 'GBP';
  else if (value.includes('€')) currency = 'EUR';
  else if (value.includes('$')) currency = 'USD';

  // Прибираємо текстові вставки на кшталт "дуже рідко", "максимум"
  value = value
    .replace(/дуже рідко/g, '')
    .replace(/максимум/g, '')
    .replace(/upto/gi, '')
    .replace(/up to/gi, '')
    .replace(/approx/gi, '')
    .replace(/~|≈/g, '')
    .trim();

  // Прибираємо валютні символи
  value = value
    .replace(/cad/gi, '')
    .replace(/usd/gi, '')
    .replace(/[$€£]/g, '')
    .trim();

  // Замінюємо "–" на "-"
  value = value.replace(/–/g, '-');

  // Діапазон?
  const parts = value.split('-');

  const nums = parts
    .map((p) =>
      parseFloat(
        p.replace(/\s/g, '').replace(',', '.'), // 7,500
      ),
    )
    .filter((n) => !isNaN(n));

  if (nums.length === 0) return null;

  const avg = nums.length === 1 ? nums[0] : (nums[0] + nums[1]) / 2;

  return Math.round(avg * EXCHANGE_RATES[currency]);
}
function parseTests(value: any): {
  toefl: number | null;
  ielts: number | null;
} {
  if (!value) {
    return { toefl: null, ielts: null };
  }

  let str = String(value).trim();

  // Варіанти з двома значеннями — TOEFL/IELTS
  if (str.includes('/')) {
    const [toeflRaw, ieltsRaw] = str.split('/').map((x) => x.trim());

    const toefl = parseFloat(toeflRaw.replace('+', '').trim());
    const ielts = parseFloat(ieltsRaw.replace('+', '').trim());

    return {
      toefl: isNaN(toefl) ? null : toefl,
      ielts: isNaN(ielts) ? null : ielts,
    };
  }

  // Варіанти де є лише IELTS (наприклад "7.0+")
  const onlyNumber = parseFloat(str.replace('+', '').trim());
  if (!isNaN(onlyNumber)) {
    return {
      toefl: null,
      ielts: onlyNumber,
    };
  }

  return { toefl: null, ielts: null };
}

export async function loadUniversities(): Promise<University[]> {
  const csvPath = './uni_base/uni_base.csv';

  const fileContent = await fs.readFile(csvPath, 'utf8');

  const records = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });

  return records.map((row: any): University => {
    const {
      Університет: name,
      Країна: country,
      Місто: city,
      'Вартість Навчання (USD/рік)': tuition,
      'Відсоток Вступу': accRate,
      'Максимальна Фінансова Допомога': maxAid,
      'Чи надається повний грант (квитки, проживання, навчання, харчування)':
        fullGrant,
      'Делайн Першої Подачі': deadline1,
      'Делайн Другої Подачі': deadline2,
      'TOEFL/IELTS': tests,
      'SAT (middle 50%)': satRange,
      Ессе: essay,
      'Рекомендаційні письма': recLetters,
      'Вартість подачі документів': appFee,
      'Платформа для подачі документів': platform,
      'Рейтинг в Країні': countryRank,
      'Рейтинг у Світі (QS)': worldRank,
      'Додаткові Коментарі': comments,
    } = row;

    const { toefl: toeflMin, ielts: ieltsMin } = parseTests(tests);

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
      tuitionUSDPerYear: parseTuition(tuition) || undefined,
      acceptanceRatePct: parseNumber(accRate) || undefined,
      maxFinancialAidUSD: parseFinancialAid(maxAid),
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
      typicalCOAFactor: 1.8,
    };
  });
}

function parseNumber(value: any): number | null {
  if (!value) return null;
  const num = parseFloat(
    String(value).replace('$', '').replace(',', '').trim(),
  );
  return isNaN(num) ? null : num;
}

function parseBoolean(value: any): boolean {
  if (!value) return false;
  const v = String(value).toLowerCase();
  return ['yes', 'так', 'true', 'y', '1'].includes(v);
}
