# Impact AI — University Admission Analyzer (Backend)

Backend for a service that evaluates a high-school student's profile for admission to top universities abroad. It scores the profile with a weighted algorithm, matches it against a database of universities, and uses GPT to write a personal analysis and action plan.

**API:** https://impact-ai-back.vercel.app
Frontend: [uni-analyzer-front](https://github.com/danylo-manuliak/uni-analyzer-front)

## Features

- **Student profiles**: grades by year, SAT/IELTS (real or mock), academic awards, extracurriculars, budget, target countries, majors and dream universities
- **Scoring engine**:
  - academic score (GPA, exams, awards) and extracurricular score on a 0–100 scale, mapped to a 1–6 rating
  - overall profile score = 50% academic + 30% extracurricular + 20% intellectual vitality
  - matching against the university base (SAT ranges, acceptance rate, cost, financial aid) with per-university fit scores and a match score for each country
- **AI analysis** (OpenAI): five parallel prompts generate academic and extracurricular feedback, an intellectual vitality review, strengths and weaknesses, and a step-by-step action plan
- Paginated profile lists and search
- Serverless deployment on Vercel through `@vendia/serverless-express`

## Tech stack

NestJS 11 · TypeScript · TypeORM · PostgreSQL · OpenAI API · class-validator · Vercel (serverless)

## Data model

`Profile` → `Grade[]`, `AcademicAward[]`, `Extracurricular[]`, `Country[]`, `AIText`, `Scores`
`Scores` stores the profile summary, per-university results and country matches as JSONB.

The university base is in `uni_base/uni_base.csv`: about 60 universities with tuition, acceptance rate, aid, SAT ranges and deadlines.

## API

| Method | Route | Description |
|---|---|---|
| `POST` | `/profiles` | Create a student profile |
| `GET` | `/profiles/page?page=&limit=` | Paginated profiles |
| `GET` | `/profiles/page-scores?page=&limit=` | Paginated profiles with scores |
| `GET` | `/profiles/search?query=&limit=` | Search profiles |
| `GET` | `/profiles/:id` | Get a profile |
| `GET` | `/profiles/scores/:id` | Get a profile's scores |
| `POST` | `/profile-scoring/:id` | Run the scoring engine |
| `POST` | `/profile-ai/:id` | Generate the AI analysis |

## Getting started

```bash
npm install
docker compose up -d     # local PostgreSQL 16
# create a .env file with the variables below
npm run start:dev        # http://localhost:8000
```

| Variable | Description |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS`, `DB_NAME` | PostgreSQL connection |
| `OPENAI_API_KEY` | OpenAI API key |
| `PORT` | HTTP port (default `8000`) |
