import axios from 'axios';

export const api = axios.create({
  baseURL: '/api'
});

// Types exhaustifs alignés sur tous les schémas Pydantic de l'API

// --- Club & carrière ---

export interface Budget {
  transfer: number;
  wages: number;
  currency: string;
}

export type BoardConfidence = 'very_low' | 'low' | 'medium' | 'high' | 'very_high';
export type FanMood = 'angry' | 'disappointed' | 'neutral' | 'happy' | 'ecstatic';
export type RecentFormTag = 'crisis' | 'poor' | 'mixed' | 'good' | 'on_fire';

export interface ClubSummary {
  id: string;
  name: string;
  shortName: string;
  stadiumName?: string | null;
  leagueId?: string | null;
  leagueName?: string | null;
  budget?: Budget | null;
  reputation?: number | null;
  country?: string | null;
  city?: string | null;
  seasonObjective?: string | null;
  boardConfidence?: BoardConfidence | null;
  fanMood?: FanMood | null;
  recentFormTag?: RecentFormTag | null;
}

/** Phase de saison (ClubManager.ClubSeasonPhase). */
export interface ClubSeasonPhaseResponse {
  phase: string;
  month: number;
  label: string;
}

export interface InboxItem {
  id: string;
  type: string;
  title: string;
  body: string;
  impact: Record<string, number>;
  createdAt?: string | null;
}

export interface CareerSummary {
  coachId?: string | null;
  name?: string | null;
  currentClubId?: string | null;
  leagueId?: string | null;
  reputation: number;
  trophies: string[];
  totalMatches: number;
  wins: number;
  draws: number;
  losses: number;
  goalsScored: number;
  goalsConceded: number;
}

export interface CoachCareerSummary {
  totalMatches: number;
  winPercentage: number;
  trophies: number;
  highestReputation: number;
  sackingCount: number;
  clubsManaged: Record<string, unknown>[];
}

export interface CoachSummary {
  id?: string | null;
  name?: string | null;
  nationality?: string | null;
  age?: number | null;
  reputation?: number | null;
  experiencePoints?: number | null;
  level?: number | null;
  experienceToNextLevel?: number | null;
  currentClubId?: string | null;
  preferredFormation?: string | null;
  specialties: string[];
  career: CoachCareerSummary;
}

/** Risque de licenciement (CoachManager.evaluate_sacking_risk). */
export interface CoachSackingRiskResponse {
  risk_level: string;
  triggers: string[];
  recent_win_rate?: number | null;
  grace_period_remaining?: number | null;
  board_confidence?: number | null;
}

/** Satisfaction du coach (0–1). */
export interface CoachSatisfactionResponse {
  satisfaction: number;
}

export interface StartCareerRequest {
  seasonYear: number;
  leagueId?: string | null;
  clubId?: string | null;
  clubName?: string | null;
  clubCity?: string | null;
  clubCountry?: string | null;
  clubCountryCode?: string | null;
  coachName?: string | null;
  coachNationality?: string | null;
  coachAge?: string | null;
  coachAvatar?: string | null;
  coachExperience?: string | null;
  coachStyle?: string | null;
  coachFormation?: string | null;
  coachPhilosophy?: string | null;
  coachTraits?: string[] | null;
  customClubName?: string | null;
  customClubCity?: string | null;
  customClubCountry?: string | null;
  customClubCountryCode?: string | null;
}

export interface LeagueCatalogClub {
  name: string;
  city?: string | null;
  shortName?: string | null;
}

export interface LeagueCatalogEntry {
  id: string;
  name: string;
  country?: string | null;
  countryCode?: string | null;
  tier?: number | null;
  clubs: LeagueCatalogClub[];
}

export interface SimpleResult {
  success: boolean;
}

export interface CareerListItem {
  id: string;
  updatedAt: string;
  clubId: string;
  seasonYear: number;
  clubName?: string | null;
}

export interface CareerListResponse {
  careers: CareerListItem[];
}

export interface LoadCareerRequest {
  gameId?: string | null;
}

// --- Squad & émotions ---

export interface SquadPlayer {
  id: string;
  name: string;
  age?: number | null;
  position?: string | null;
  overall?: number | null;
  potential?: number | null;
  morale?: number | null;
  fitness?: number | null;
  status?: string | null;
  value?: number | null;
  wage?: number | null;
  /** Numéro de maillot (API: jersey_number) */
  jersey_number?: number | null;
  /** Date fin contrat (ISO) */
  contract_expires?: string | null;
  /** Noms ou ids des traits du joueur */
  traits?: string[] | null;
}

export interface SquadResponse {
  clubId?: string | null;
  players: SquadPlayer[];
}

export interface TraitInfo {
  id: string;
  name: string;
  category: string;
  description: string;
  positive: boolean;
}

export type EmotionTag =
  | 'very_unhappy'
  | 'unhappy'
  | 'neutral'
  | 'happy'
  | 'ecstatic'
  | 'exhausted';

export interface PlayerEmotionState {
  playerId: string;
  name: string;
  morale: number;
  form: number;
  fatigue: number;
  status: string;
  experienceLevel: string;
  traits: TraitInfo[];
  emotionTag?: EmotionTag | null;
}

export interface SquadEmotionStateResponse {
  clubId: string;
  players: PlayerEmotionState[];
}

export interface PlayerIssue {
  playerId: string;
  type: string;
  message: string;
}

// --- Tactiques ---

export interface TacticsLineupSlot {
  position: string;
  playerId?: string | null;
}

export interface TacticsResponse {
  formation: string;
  mentality: string;
  style: string;
  lineup: TacticsLineupSlot[];
  pressingIntensity?: number | null;
  defensiveLineHeight?: number | null;
  width?: number | null;
  tempo?: number | null;
  passingRisk?: number | null;
}

export interface TacticsUpdateRequest {
  formation?: string;
  mentality?: string;
  style?: string;
  pressingIntensity?: number;
  defensiveLineHeight?: number;
  width?: number;
  tempo?: number;
  passingRisk?: number;
}

/** Slot de formation avec coordonnées terrain (%). */
export interface FormationSlotOut {
  position: string;
  x: number;
  y: number;
  priority?: number;
}

export interface FormationSlotsResponse {
  formation: string;
  slots: FormationSlotOut[];
}

/** Rapport TacticManager (meilleures/pires formations, styles). */
export interface TacticalReportResponse {
  best_formations: Array<{ name: string; win_rate: number; goals_per_match: number; matches: number }>;
  worst_formations: Array<{ name: string; win_rate: number; goals_per_match: number; matches: number }>;
  style_effectiveness: Record<string, { win_rate?: number; matches?: number; avg_possession?: number }>;
  total_matches_tracked: number;
}

/** Besoin de recrutement par poste (SquadAnalytics). */
export interface SquadNeedItem {
  position: string;
  priority: string;
  current_cover: number;
  required_cover: number;
  average_ability: number;
  recommended_ability: number;
  urgency: string;
}

/** Analyse effectif: équilibre et besoins (SquadManagement.SquadAnalytics). */
export interface SquadAnalyticsResponse {
  position_distribution: Record<string, number>;
  age_distribution: Record<string, number>;
  ability_distribution: Record<string, number>;
  total_players: number;
  average_age: number;
  average_ability: number;
  total_value: number;
  squad_balance_score: number;
  needs: SquadNeedItem[];
}

/** Aperçu effectif (TeamService.get_squad_overview). */
export interface SquadOverviewResponse {
  player_count: number;
  available_players: number;
  total_value: number;
  average_ability: number;
  average_age: number;
  squad_balance_score: number;
  preferred_formation?: string | null;
  club_id?: string | null;
}

/** Conformité effectif (TeamService.validate_squad_compliance). */
export interface SquadComplianceResponse {
  is_compliant: boolean;
  critical: string[];
  warnings: string[];
  needs: SquadNeedItem[];
}

/** Recommandations tactiques IA (TacticService.analyze_and_recommend). */
export interface TacticsAnalysisResponse {
  formation_fitness: Record<string, number>;
  recommended_formation: string;
  recommended_style: string;
  confidence_score: number;
  style_effectiveness: Record<string, number>;
  opponent_exploitation: Record<string, number>;
  alternatives: Array<{ formation: string; score: number }>;
}

// --- Academy ---

export interface AcademyOverviewResponse {
  clubId?: string | null;
  level: string;
  monthlyBudget: number;
  currentBalance: number;
  intakeCapacity: number;
  youthSquadSize?: number;
}

export interface YouthPlayerSummary {
  id: string;
  name: string;
  age: number;
  position: string;
  potential: number;
  currentAbility: number;
}

export interface YouthSquadResponse {
  youthPlayers: YouthPlayerSummary[];
}

export interface AcademyIntakeEntry {
  season: number;
  count: number;
  avgPotential: number;
  cost: number;
  successRate: number;
}

export interface AcademyIntakeHistoryResponse {
  clubId?: string | null;
  entries: AcademyIntakeEntry[];
}

// --- League & fixtures ---

export interface LeagueTableEntry {
  clubId: string;
  clubName: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  position: number;
}

export interface LeagueTableResponse {
  leagueId: string;
  name: string;
  seasonYear: number;
  table: LeagueTableEntry[];
}

export interface FixtureSummary {
  matchId: string;
  date: string;
  competition: string;
  homeTeam: string;
  awayTeam: string;
  homeTeamId: string;
  awayTeamId: string;
  status: string;
  daysDiff?: number | null;
}

export interface FixturesResponse {
  fixtures: FixtureSummary[];
}

// --- Medical ---

export interface InjurySummary {
  playerId: string;
  playerName: string;
  type: string;
  severity: string;
  estimatedReturnDate?: string | null;
  injuredOn?: string | null;
}

export interface InjuriesResponse {
  injuries: InjurySummary[];
}

// --- Staff ---

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  wagePerWeek?: number | null;
  contractEnd?: string | null;
  rating?: number | null;
  department?: string | null;
  nationality?: string | null;
}

export interface StaffResponse {
  staff: StaffMember[];
}

/** Rapport d'optimisation staff (StaffManager) */
export interface StaffOptimizationReport {
  current_coverage: Record<string, number>;
  gaps_identified: string[];
  redundancies: Array<{ role: string; current_count: number; max_recommended: number; excess: number }>;
  recommended_hires: Array<{
    role: string;
    candidate?: { id: string; name: string; overall: number; specialties: unknown[]; experience: number };
    estimated_cost?: number;
    quality_score?: number;
    fit_score?: number;
    recommended?: boolean;
    reason?: string;
  }>;
  budget_impact: number;
  efficiency_score: number;
  recommendations: string[];
}

/** Métriques de performance d'un membre du staff */
export interface StaffPerformanceMetricsOut {
  staff_id: string;
  training_contribution: number;
  player_development_impact: number;
  tactical_effectiveness: number;
  budget_efficiency: number;
  overall_performance: number;
  kpis: Record<string, unknown>;
}

export interface StaffPerformanceResponse {
  performance: Record<string, StaffPerformanceMetricsOut>;
}

// --- Finances ---

export interface FinanceOverviewResponse {
  clubId: string;
  currentBalance: number;
  monthlyWageBill: number;
  transferBudget: number;
  ffpStatus: string;
  wageBillByPosition?: Record<string, number> | null;
}

export interface FinancialReport {
  clubId: string;
  season: number;
  totalRevenue: number;
  totalExpense: number;
  netBalance: number;
  ffpCompliant: boolean;
}

export interface FinanceHistoryPoint {
  month: string;
  balance: number;
  wageBill: number;
  revenue: number;
  expense: number;
}

export interface AvailableBudgetResponse {
  totalAvailable: number;
  transferAvailable: number;
  wageAvailable: number;
  infrastructureAvailable: number;
  reserveRequired: number;
  safeSpending: number;
  uncommittedFunds?: number | null;
}

export interface ProjectionsResponse {
  totalProjectedRevenue: number;
  totalProjectedExpense: number;
  projectedNetBalance: number;
  projectedFinalBalance: number;
  raw?: Record<string, unknown> | null;
}

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface RiskAssessmentResponse {
  clubId: string;
  riskScore: number;
  riskLevel: RiskLevel;
  riskFactors: Record<string, boolean>;
  recommendations: string[];
}

export interface BudgetDetailResponse {
  clubId: string;
  season: number;
  totalBalance: number;
  transferBudget: number;
  wageBudget: number;
  infrastructureBudget: number;
  debts: number;
  financialHealth: number;
  revenuesByType: Record<string, number>;
  expensesByType: Record<string, number>;
  totalRevenue: number;
  totalExpense: number;
  netIncome: number;
}

export interface FinancialHealthResponse {
  clubId: string;
  currentBalance: number;
  debtRatio: number;
  wageToRevenueRatio: number;
  ffpCompliance: boolean;
  financialHealthScore: number;
  transferBudgetUtilization: number;
  riskLevel: string;
}

// --- Match meta & live ---

export interface MatchMetaTeam {
  id: string;
  name: string;
  shortName: string;
  colorPrimary: string;
  colorSecondary?: string | null;
}

export interface MatchMetaResponse {
  matchId: string;
  homeTeam: MatchMetaTeam;
  awayTeam: MatchMetaTeam;
  status: string;
  durationSeconds: number;
  halfDurationSeconds: number;
}

export interface MatchStoryline {
  headline: string;
  tags: string[];
  keyPoints: string[];
}

export interface OpponentKeyPlayer {
  playerId: string;
  name: string;
  position: string;
  overall: number;
  form: number;
}

export interface MatchPreviewResponse {
  matchId: string;
  opponentClubId: string;
  opponentName: string;
  opponentFormation: string;
  opponentStyle: string;
  opponentRecentForm: string[];
  strengths: string[];
  weaknesses: string[];
  keyPlayers: OpponentKeyPlayer[];
}

/** Joueur dans la composition pré-match */
export interface PreMatchLineupPlayer {
  id: string;
  name: string;
  number?: number | null;
  position: string;
}

export interface PreMatchTactics {
  formation: string;
  mentality: string;
  style: string;
}

export interface PreMatchCoach {
  id?: string | null;
  name: string;
  nationality?: string | null;
  formation?: string | null;
}

export interface PreMatchReferee {
  name: string;
  style: string;
  nationality: string;
}

/** Réponse pré-match : compositions, classement, tactiques, coachs, arbitre */
export interface PreMatchResponse {
  matchId: string;
  homeLineup: PreMatchLineupPlayer[];
  awayLineup: PreMatchLineupPlayer[];
  standings?: LeagueTableResponse | null;
  homeTactics: PreMatchTactics;
  awayTactics: PreMatchTactics;
  homeCoach: PreMatchCoach;
  awayCoach: PreMatchCoach;
  referee: PreMatchReferee;
}

export interface LivePlayerState {
  id: string;
  teamId: string;
  number?: number | null;
  role?: string | null;
  x: number;
  y: number;
  hasBall: boolean;
}

export interface LiveEventSummary {
  id: string;
  type: string;
  minute: number;
  teamId: string;
  playerId?: string | null;
  location?: { [k: string]: number } | null;
}

export interface LiveStatePayload {
  matchTimeSeconds: number;
  score: { [team: string]: number };
  phase: string;
  ball: { [coord: string]: number };
  players: LivePlayerState[];
  currentEvent?: LiveEventSummary | null;
  commentary?: string | null;
}

// --- Temps & training ---

export interface AdvanceTimeRequest {
  days: number;
}

export interface AdvanceTimeResponse {
  currentDate: string;
  datesAdvanced?: number;
  matchesPlayed?: Array<{ date?: string; match_id?: string; ok?: boolean; error?: string }>;
}

export interface AdvanceUntilNextMatchResponse {
  advanced: number;
  played: boolean;
  reason?: string | null;
  currentDate: string;
}

export interface PlayTodayMatchResult {
  match_id: string;
  simulated: boolean;
  error?: string | null;
}

export interface PlayTodayResponse {
  played: boolean;
  date: string;
  matches: PlayTodayMatchResult[];
  reason?: string | null;
  currentDate: string;
}

export interface CurrentDateResponse {
  currentDate: string;
}

export interface TrainingPlanSessionSummary {
  id: string;
  date: string;
  focusCategory: string;
  intensity: string;
  durationMinutes: number;
  playersCount: number;
  riskOverall?: number | null;
  objective?: string | null;
}

export interface TrainingPlanResponse {
  clubId: string;
  weekStart: string;
  sessions: TrainingPlanSessionSummary[];
}

export interface TrainingExecuteRequest {
  weekStart?: string | null;
}

export interface TrainingAnalyticsResponse {
  sessionsCompleted: number;
  injuriesCaused: number;
  totalGains: Record<string, number>;
  riskManagementScore: number;
  medicalEfficiency: number;
  fatigueManagement: Record<string, number>;
}

// --- Transferts & contrats ---

export interface TransferContractPayload {
  salary: number;
  durationYears: number;
  bonuses?: Record<string, number> | null;
  releaseClause?: number | null;
  signingBonus?: number | null;
}

export interface TransferSummary {
  id: string;
  playerId: string;
  playerName?: string | null;
  fromClubId: string;
  toClubId: string;
  type: string;
  fee: number;
  date: string;
  status: string;
}

export interface TransferHistoryResponse {
  transfers: TransferSummary[];
}

export interface TransferProposalRequest {
  playerId: string;
  sellingClubId?: string | null;
  buyingClubId?: string | null;
  transferType: string;
  proposedFee: number;
  proposedContract: TransferContractPayload;
}

export interface TransferResult {
  success: boolean;
  message?: string | null;
  transfer?: TransferSummary | null;
}

export interface SellPlayerRequest {
  playerId: string;
  askingPrice: number;
  buyingClubId?: string | null;
}

export interface ContractSummary {
  id: string;
  playerId: string;
  clubId: string;
  weeklySalary: number;
  contractEnd?: string | null;
  contractType: string;
  releaseClause?: number | null;
  signingBonus?: number | null;
  active: boolean;
  daysRemaining?: number | null;
}

export interface ContractRenewRequest {
  salary: number;
  durationYears: number;
  bonuses?: Record<string, number> | null;
  releaseClause?: number | null;
  signingBonus?: number | null;
}

export interface ExpiringContractSummary {
  playerId: string;
  name: string;
  daysRemaining: number;
  currentSalary: number;
  role: string;
}

export interface ExpiringContractsResponse {
  items: ExpiringContractSummary[];
}

export interface ScoutReportResponse {
  player_id: string;
  recommendation: string;
  overall_estimate: { low?: number; high?: number; estimated?: number };
  potential_estimate: { low?: number; high?: number; estimated?: number; growth_margin?: number };
  value_estimate: { min?: number; max?: number; estimated?: number };
  confidence: number;
  quality_estimate: string;
  scouting_cost: number;
  traits_discovered_count: number;
}

export interface TransferWindowStatusResponse {
  open: boolean;
}

export interface MarketPlayerEntry {
  playerId: string;
  name: string;
  age: number;
  position: string;
  overall: number;
  potential: number;
  valueEstimate: number;
  status: string;
  clubId?: string | null;
  clubName?: string | null;
}

export interface MarketPlayersResponse {
  players: MarketPlayerEntry[];
}

// --- Press & jobs ---

export interface PressExchangePayload {
  question: string;
  answer: string;
  category: string;
}

export interface PressConferencePayload {
  matchId: string;
  homeClubId: string;
  awayClubId: string;
  matchDate?: string | null;
  exchanges: PressExchangePayload[];
}

export interface JobOfferPayload {
  offerId: string;
  clubId: string;
  clubName: string;
  leagueId: string;
  leagueName: string;
  salary: number;
  contractYears: number;
  objective: string;
}

export interface JobOffersResponse {
  offers: JobOfferPayload[];
}

// --- Player card ---

export type RoleTag = 'key_player' | 'first_team' | 'rotation' | 'backup' | 'hot_prospect';

export interface PlayerCardResponse {
  playerId: string;
  name: string;
  age: number;
  nationality: string;
  heightCm: number;
  weightKg: number;
  preferredFoot: string;
  clubId?: string | null;
  position: string;
  bestPosition: string;
  overall: number;
  potential: number;
  form: number;
  morale: number;
  fatigue: number;
  status: string;
  experienceLevel: string;
  traits: TraitInfo[];
  contract?: ContractSummary | null;
  careerStats: Record<string, number>;
  emotionTag?: EmotionTag | null;
  roleTag?: RoleTag | null;
  attributes: Record<string, Record<string, number>>;
}

