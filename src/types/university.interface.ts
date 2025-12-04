export interface University {
  id?: string;
  name: string;
  country: string;
  city?: string;
  tuitionUSDPerYear?: number;
  acceptanceRatePct?: number;
  maxFinancialAidUSD?: number | null;
  fullGrantAvailable?: boolean;
  deadline1?: string;
  deadline2?: string;
  toeflMin?: number | null;
  ieltsMin?: number | null;
  satMidLower?: number | null;
  satMidUpper?: number | null;
  essayRequired?: boolean;
  recLettersRequired?: number | null;
  applicationFeeUSD?: number | null;
  platform?: string;
  countryRank?: number | null;
  worldRankQS?: number | null;
  programDifficulty?: 'low' | 'medium' | 'high';
  typicalCOAFactor?: number;
}
export interface UniResults {
  university: University;
  fits: {
    AcadFit: number;
    ECFit: number;
    IVFit: number;
    ExamsFit: number;
    FinFit: number;
    CountryFit: number;
  };
  matchScore: number;
  rawMatchScore: number;
  classification: string;
  financialAid: {
    status: string;
    typicalRanges: string[];
    notes: string;
    maxAid:number;
  };
  coa: number;
}
