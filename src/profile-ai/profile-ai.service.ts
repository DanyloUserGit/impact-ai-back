import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import OpenAI from 'openai';
import { AIText } from 'src/profile/entities/ai-text.entity';
import { Profile } from 'src/profile/entities/profile.entity';
import { Repository } from 'typeorm';

@Injectable()
export class ProfileAiService {
  private openai: OpenAI;
  constructor(
    @InjectRepository(Profile)
    private profileRepository: Repository<Profile>,
    @InjectRepository(AIText)
    private aiTextRepository: Repository<AIText>,
  ) {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  async generateAIData(profileId: string) {
    try {
      const profile = await this.profileRepository.findOne({
        where: { id: profileId },
        relations: [
          'gpa',
          'academicAwards',
          'extracurriculars',
          'scores',
          'aiText',
        ],
      });
      if (!profile) throw new NotFoundException('Profile not found');

      // 🧠 Генеруємо всі промпти
      const academic = await this.generateAcademicText(profile);
      const extracurricular = await this.generateExtracurricularText(profile);
      const vitality = await this.generateIntellectualVitalityText(profile);
      const strongWeak = await this.generateStrengthWeakSummaryJSON(profile);
      const actionPlan = await this.generateActionPlanJSON(profile);

      // 🧠 Паралельний виклик GPT
      const [
        academicText,
        extracurricularText,
        vitalityText,
        strongWeakJSON,
        actionPlanJSON,
      ] = await Promise.all([
        this.createPrompt(academic.prompt, academic.role),
        this.createPrompt(extracurricular.prompt, extracurricular.role),
        this.createPrompt(vitality.prompt, vitality.role),
        this.createPrompt(strongWeak.prompt, strongWeak.role),
        this.createPrompt(actionPlan.prompt, actionPlan.role),
      ]);

      // 🧠 Парсимо JSON-и
      const strongWeakParsed = JSON.parse(strongWeakJSON);
      const actionPlanParsed = JSON.parse(actionPlanJSON);

      // 🧠 Створюємо або оновлюємо aiText
      const aiText = profile.aiText
        ? profile.aiText
        : this.aiTextRepository.create();

      aiText.academicText = academicText;
      aiText.extraCurricularText = extracurricularText;
      aiText.intellectualVitalityText = vitalityText;
      aiText.strongWeakSummary = strongWeakParsed;
      aiText.actionPlan = actionPlanParsed;
      aiText.profile = profile;

      // 🧠 Зберігаємо
      await this.aiTextRepository.save(aiText);

      // Прив'язуємо до профілю якщо треба
      if (!profile.aiText) {
        profile.aiText = aiText;
        await this.profileRepository.save(profile);
      }

      return aiText;
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  private async createPrompt(prompt: string, role: string): Promise<string> {
    const response = await this.openai.chat.completions.create({
      model: 'gpt-5',
      messages: [
        { role: 'system', content: role },
        { role: 'user', content: prompt },
      ],
    });

    return response.choices[0]?.message?.content?.trim() || '';
  }

  private async generateAcademicText(profile: Profile) {
    try {
      const role =
        'Ти — професійний освітній консультант з міжнародних вступів до топ-університетів світу';
      const prompt = `
        ЗАВДАННЯ: Проаналізуй профіль студента на основі наданих даних із бази даних та напиши розгорнутий академічний висновок українською мовою у формі експертного аналітичного звіту.

        ГОЛОВНІ УМОВИ:
        - НЕ повторюй і НЕ перераховуй вхідні дані (ПІБ, школа, громадянство, бали тощо) буквально.
        - НЕ дублюй значення балів у форматі списку.
        - Використовуй дані лише всередині аналітичних висновків.
        - Текст має бути СУЦІЛЬНИМ, в ОДНОМУ абзаці, БЕЗ списків, БЕЗ підзаголовків, БЕЗ розбиття на розділи та БЕЗ переносів рядків.
        - Заборонено вставляти службові назви полів (gpa, satScore, academicAwards тощо).
        - Дозволено виділяти конкретні значення тегом <strong>.

        ЗМІСТ АНАЛІЗУ (обовʼязково включити логічно, без форматування):
        - Оцінку динаміки навчальних результатів (GPA) із висновком про стабільність або зростання.
        - Аналіз результатів SAT та IELTS з оцінкою конкурентоспроможності на міжнародному рівні.
        - Оцінку наявності або відсутності академічних нагород та їх вплив на силу профілю.
        - Аналіз позакласної діяльності та рівня залученості студента поза класом.
        - Загальний висновок щодо академічного потенціалу та перспектив вступу до провідних університетів (MIT, Ivy League, Oxbridge тощо).
        - Чітке зазначення сильних та слабких сторін профілю.

        СТИЛЬ:
        - Формальний.
        - Аналітичний.
        - Як висновок освітнього консультанта або admissions officer.
        - Без емодзі.
        - Без звертань.
        - Професійна лексика.

        ВХІДНІ ДАНІ (для аналізу, не для копіювання в текст):
        ПІБ: ${profile.name} ${profile.surname}
        Громадянство: ${profile.citizenship}
        Школа: ${profile.highSchool}
        Клас: ${profile.gradeLevel}
        GPA: ${JSON.stringify(profile.gpa)}
        SAT: ${profile.satScore}, mock: ${profile.isSatMock}
        IELTS: ${profile.ieltsScore}, mock: ${profile.isIeltsMock}
        Нагороди: ${JSON.stringify(profile.academicAwards)}
        Позакласна діяльність: ${JSON.stringify(profile.extracurriculars)}
        Цільові спеціальності: ${JSON.stringify(profile.targetMajors)}
        Університети мрії: ${JSON.stringify(profile.dreamUniversities)}

        РЕЗУЛЬТАТ: Поверни ОДИН суцільний експертний аналітичний текст без переносу рядків.
        `;

      return { role, prompt };
    } catch (e) {
      throw e;
    }
  }
  private async generateExtracurricularText(profile: Profile) {
    try {
      const role =
        'Ти — професійний освітній консультант з міжнародних вступів до топ-університетів світу';

      const prompt = `
        ЗАВДАННЯ: Проаналізуй рівень позакласної діяльності студента на основі наданих даних та напиши експертний аналітичний висновок українською мовою у форматі "Extracurricular Rating".

        ГОЛОВНІ УМОВИ:
        - НЕ перелічуй подані активності буквально.
        - НЕ копіюй назви, ролі або формулювання діяльностей.
        - НЕ повторюй вхідні дані у вигляді списку.
        - Не використовуй технічні назви полів (extracurriculars, level, role тощо).
        - Текст має бути СУЦІЛЬНИМ, в ОДНОМУ абзаці, БЕЗ списків, БЕЗ нумерації, БЕЗ підзаголовків, БЕЗ переносів рядків.
        - Дозволено виділяти конкретні рівні або оцінку тегом <strong>.

        ЗМІСТ АНАЛІЗУ:
        Текст повинен включати логічну оцінку:
        - кількості та якості позакласних активностей,
        - рівня залученості,
        - наявності або відсутності лідерського досвіду,
        - звʼязку позакласної діяльності з академічними інтересами,
        - впливу цього компоненту на вступ до конкурентних університетів,
        - чітке пояснення, чи є цей компонент сильною стороною чи критичним недоліком профілю,
        - рекомендаційний висновок щодо необхідності розвитку цього аспекту.

        СТИЛЬ:
        - Формальний.
        - Аналітичний.
        - Як у звіті admissions officer.
        - Без емодзі.
        - Без звертань.
        - Професійна лексика.

        ВХІДНІ ДАНІ (для аналізу, не для копіювання):
        Позакласна діяльність: ${JSON.stringify(profile.extracurriculars)}
        Цільові спеціальності: ${JSON.stringify(profile.targetMajors)}
        Університети мрії: ${JSON.stringify(profile.dreamUniversities)}

        РЕЗУЛЬТАТ: Поверни рівень у форматі ОДИН суцільний аналітичний абзац без переносу рядків.
        `;

      return { role, prompt };
    } catch (e) {
      throw e;
    }
  }
  private async generateIntellectualVitalityText(profile: Profile) {
    try {
      const role =
        'Ти — професійний освітній консультант з міжнародних вступів до топ-університетів світу';

      const prompt = `
        ЗАВДАННЯ: Проаналізуй інтелектуальну життєздатність студента (Intellectual Vitality) на основі наданих даних та напиши експертний аналітичний текст українською мовою.

        ГОЛОВНІ УМОВИ:
        - НЕ повторюй та НЕ перераховуй дані буквально.
        - НЕ копіюй значення у вигляді списку.
        - Використовуй інформацію лише всередині аналітичних тверджень.
        - Текст має бути СУЦІЛЬНИМ, в ОДНОМУ абзаці, БЕЗ списків, БЕЗ підзаголовків і БЕЗ переносів рядків.
        - Заборонено використовувати внутрішні назви змінних, полів або масивів.
        - Дозволено виділяти ключові показники через <strong>.

        ЗМІСТ АНАЛІЗУ:
        Текст має логічно охоплювати:
        - взаємозв’язок між академічними результатами та здатністю до навчання;
        - оцінку наявності або відсутності інтелектуальних проявів поза класом;
        - аналіз академічної цікавості, ініціативи та глибини за обраними напрямами;
        - оцінку відповідності між задекларованими інтересами та реальними діями;
        - роль цього аспекту у відборі до провідних університетів;
        - чіткий підсумок щодо сили або слабкості інтелектуальної складової профілю.

        СТИЛЬ:
        - Формальний.
        - Аналітичний.
        - У стилі admissions officer або освітнього консультанта.
        - Без емодзі.
        - Без звертань.
        - Професійна термінологія.

        ВХІДНІ ДАНІ (для аналізу, не для копіювання):
        GPA: ${JSON.stringify(profile.gpa)}
        SAT: ${profile.satScore}, mock: ${profile.isSatMock}
        IELTS: ${profile.ieltsScore}, mock: ${profile.isIeltsMock}
        Академічні нагороди: ${JSON.stringify(profile.academicAwards)}
        Позакласна діяльність: ${JSON.stringify(profile.extracurriculars)}
        Цільові спеціальності: ${JSON.stringify(profile.targetMajors)}
        Університети мрії: ${JSON.stringify(profile.dreamUniversities)}

        РЕЗУЛЬТАТ: Поверни ОДИН суцільний аналітичний текст без переносу рядків, який оцінює Intellectual Vitality студента.
        `;

      return { role, prompt };
    } catch (e) {
      throw e;
    }
  }
  private async generateStrengthWeakSummaryJSON(profile: Profile) {
    try {
      const role =
        'Ти — професійний освітній консультант з міжнародних вступів до топ-університетів світу';

      const prompt = `
        ЗАВДАННЯ: На основі профілю студента сформуй аналітичну оцінку у форматі JSON.

        ОБОВʼЯЗКОВО:
        - Поверни ВИКЛЮЧНО валідний JSON без будь-якого іншого тексту.
        - Формат відповіді СТРОГО:
        {
        "strong": string[],
        "weak": string[],
        "summary": string
        }
        - Кожен елемент масиву — це одне завершене аналітичне твердження.
        - НЕ копіюй вхідні дані буквально.
        - НЕ перелічуй значення як список чисел (не "SAT 1500, IELTS 7.5").
        - Формулюй висновки аналітично.
        - Заборонено використовувати технічні назви змінних і полів.
        - Не використовуй маркери списків, не нумеруй, не додавай заголовків.
        - Не пиши нічого поза JSON.

        НАПОВНЕННЯ:
        Масив "strong" має включати:
        - досягнення в навчанні,
        - якість академічної підготовки,
        - відповідність спеціальностям,
        - конкурентні результати тестів.

        Масив "weak" має включати:
        - проблеми з позакласною активністю,
        - відсутність нагород або інтелектуальної глибини,
        - фінансові або стратегічні ризики,
        - невідповідність між цілями та реальністю.

        Текст "summary" має включати:
        - загальну оцінку потенціалу,
        - позицію студента серед конкурентів,
        - основний фактор ризику,
        - короткий підсумковий висновок.

        ВХІДНІ ДАНІ (лише для аналізу):
        GPA: ${JSON.stringify(profile.gpa)}
        SAT: ${profile.satScore}, mock: ${profile.isSatMock}
        IELTS: ${profile.ieltsScore}, mock: ${profile.isIeltsMock}
        Академічні нагороди: ${JSON.stringify(profile.academicAwards)}
        Позакласна діяльність: ${JSON.stringify(profile.extracurriculars)}
        Цільові спеціальності: ${JSON.stringify(profile.targetMajors)}
        Університети мрії: ${JSON.stringify(profile.dreamUniversities)}
        Бюджет: ${profile.budget}
        Громадянство: ${profile.citizenship}

        РЕЗУЛЬТАТ: ПОВЕРНИ ЛИШЕ JSON У ВКАЗАНОМУ ФОРМАТІ.
        `;

      return { role, prompt };
    } catch (e) {
      throw e;
    }
  }
  private async generateActionPlanJSON(profile: Profile) {
    try {
      const role = `Ти — професійний консультант з підготовки до вступу в топ університети світу.`;

      const gpaYears = profile.gpa.map((g) => g.year).sort((a, b) => a - b);

      const currentYear = gpaYears[gpaYears.length - 1];
      const totalYears = gpaYears.length;

      const progressStep = Math.floor(100 / totalYears);

      const prompt = `
ЗАВДАННЯ: Побудувати багаторічний Action Plan ТІЛЬКИ по роках з GPA.

ТИПИ ДАНИХ (ОБОВʼЯЗКОВО ДОТРИМУВАТИСЯ):

PlanType = "Позанавчальна" | "Тести" | "Вступ" | "Дослідження"
DeadlineType = "Весна" | "Літо" | "Осінь" | "Зима"

interface Plan {
  text: string
  type: PlanType
  deadline: DeadlineType
}

interface ActionPlan {
  year: number
  plan: Plan[]      // масив планів на рік
  progress: number
  isCurrent?: boolean
}

ОБОВʼЯЗКОВО:
- Використовуй ТІЛЬКИ ці роки: ${JSON.stringify(gpaYears)}
- НЕ вигадуй інші роки
- Повертай ВИКЛЮЧНО валідний JSON масив без жодного коментаря:
[
  {
    "year": number,
    "plan": [
      {
        "text": string,
        "type": "Позанавчальна" | "Тести" | "Вступ" | "Дослідження",
        "deadline": "Весна" | "Літо" | "Осінь" | "Зима"
      }
    ],
    "progress": number,
    "isCurrent": boolean
  }
]

ПРАВИЛА:
- Роки у порядку: ${JSON.stringify(gpaYears)}
- progress збільшується приблизно на +${progressStep}% кожного року
- Для останнього року (${currentYear}) progress = 100 і isCurrent = true
- Для інших років isCurrent = false або не вказується
- Для КОЖНОГО року створи 2–5 обʼєктів Plan в масиві "plan"
- У поле "text" пиши тільки суть дії (❌ без нумерації: "1.", "-", "•" і т.д.)

ВХІДНІ ДАНІ КАНДИДАТА:
GPA: ${JSON.stringify(profile.gpa)}
SAT: ${profile.satScore}, mock: ${profile.isSatMock}
IELTS: ${profile.ieltsScore}, mock: ${profile.isIeltsMock}
Awards: ${JSON.stringify(profile.academicAwards)}
Extracurriculars: ${JSON.stringify(profile.extracurriculars)}
Цілі (major): ${JSON.stringify(profile.targetMajors)}
Країни: ${JSON.stringify(profile.targetCountries)}
Бюджет: ${profile.budget}
Dream Universities: ${JSON.stringify(profile.dreamUniversities)}

РЕЗУЛЬТАТ:
Поверни ЛИШЕ валідний JSON, який підходить під інтерфейс:

export interface ActionPlan {
  year: number;
  plan: Plan[];
  progress: number;
  isCurrent?: boolean;
}
    `;

      return { role, prompt };
    } catch (e) {
      throw e;
    }
  }
}
