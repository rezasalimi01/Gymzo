export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = شنبه ... 6 = جمعه

export type SectionCategory =
  | 'cardio_warmup'
  | 'mobility'
  | 'activation'
  | 'isometric'
  | 'specific_warmup'
  | 'main'
  | 'core'
  | 'cardio_base'
  | 'rest';

export interface Exercise {
  id: string;
  sectionTitle: string;
  sectionCategory: SectionCategory;
  name: string;
  subtitle?: string;
  alternativeName?: string;
  sets: number;
  repsText: string;
  isTimed?: boolean;
  durationSeconds?: number;
  isUnilateral?: boolean;
  intensity?: string;
  restText?: string;
  restSeconds?: number;
  tempo?: string;
  notes?: string;
  isKneeSafetyNote?: boolean;
  referenceUrl?: string;
  alternativeUrl?: string;
}

export interface WorkoutDay {
  id: string; // 'day-1' ... 'day-7'
  dayNumber: number;
  title: string;
  focus: string;
  isRestDay?: boolean;
  estimatedMinutes: number;
  exercises: Exercise[];
}

export interface WorkoutProgram {
  id: string;
  name: string;
  description: string;
  days: WorkoutDay[];
}

/** Map each weekday (0=شنبه .. 6=جمعه) to a WorkoutDay id or null (rest) */
export type WeeklySchedule = Record<WeekdayIndex, string | null>;

export interface SetLog {
  completed: boolean;
  weightKg?: string;
  reps?: string;
  completedAt?: string;
}

export interface ExerciseLog {
  exerciseId: string;
  sets: SetLog[];
  note?: string;
}

export interface SessionLog {
  id: string; // e.g., `${isoDate}_${workoutDayId}`
  isoDate: string; // YYYY-MM-DD (Gregorian key for reliable sorting & Kashi conversion)
  workoutDayId: string;
  workoutTitle: string;
  startedAt: string;
  finishedAt?: string;
  completed: boolean;
  exercises: Record<string, ExerciseLog>;
}

export interface WeightEntry {
  id: string;
  isoDate: string;
  weightKg: number;
}

export type FitnessGoal = 'muscle_gain' | 'fat_loss' | 'knee_recovery' | 'general_fitness';

export interface UserProfile {
  name: string;
  age?: number;
  heightCm?: number;
  weightKg?: number;
  goal: FitnessGoal;
  onboardingCompleted: boolean;
  updatedAt: string;
}

export type ColorMode = 'dark' | 'light';

export interface AppSettings {
  accentHex: string;
  colorMode: ColorMode;
  autoStartRestTimer: boolean;
  autoStartExerciseTimer: boolean;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
}

export interface LocalVideoMeta {
  exerciseId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  updatedAt: string;
}

export interface UpdateMeta {
  dismissedVersion?: string;
  lastCheckedAt?: string;
}

export interface StoredAppData {
  version: number;
  profile: UserProfile;
  settings: AppSettings;
  schedule: WeeklySchedule;
  weightHistory: WeightEntry[];
  sessions: Record<string, SessionLog>;
  program: WorkoutProgram;
  updateMeta?: UpdateMeta;
}

export interface BackupPayload {
  app: 'GymZo' | 'Gymzo';
  schemaVersion: number;
  exportedAt: string;
  exportedAtJalali?: string;
  data: StoredAppData;
}
