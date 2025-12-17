export interface UserProfile {
  id: string;
  name: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  height: number;
  weight: number;
  targetWeight: number;
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'very_active' | 'extreme';
  goals: ('weight_loss' | 'muscle_gain' | 'maintenance' | 'athletic_performance')[];
  dietaryPreferences: string[];
  allergies: string[];
  
  dailyCalories: number;
  dailyProtein: number;
  dailyCarbs: number;
  dailyFats: number;
  
  bodyFatPercentage?: number;
  measurements?: BodyMeasurements;
  
  units: 'metric' | 'imperial';
  onboardingComplete: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BodyMeasurements {
  neck?: number;
  shoulders?: number;
  chest?: number;
  waist?: number;
  hips?: number;
  thighs?: number;
  arms?: number;
  date: string;
}

export interface FoodAnalysis {
  id: string;
  imageUri: string;
  timestamp: string;
  
  foodItems: string[];
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'pre_workout' | 'post_workout';
  portionSize: 'small' | 'medium' | 'large';
  healthScore: number;
  
  recipe?: RecipeReconstruction;
  healthierAlternative?: HealthierVersion;
}

export interface RecipeReconstruction {
  ingredients: { item: string; quantity: string }[];
  steps: string[];
  cookingMethods: string[];
  estimatedPrepTime: number;
  estimatedCost: number;
}

export interface HealthierVersion {
  modifications: string[];
  calorieReduction: number;
  macroAdjustments: { protein: number; carbs: number; fats: number };
  recipe: RecipeReconstruction;
}

export interface ExerciseAnalysis {
  id: string;
  videoUri: string;
  timestamp: string;
  
  exerciseName: string;
  muscleGroups: string[];
  
  formQualityScore: number;
  detectedIssues: FormIssue[];
  
  reps?: number;
  sets?: number;
  weight?: number;
  
  injuryRisk: 'low' | 'moderate' | 'high';
  corrections: string[];
}

export interface FormIssue {
  severity: 'minor' | 'moderate' | 'severe';
  bodyPart: string;
  description: string;
  correction: string;
}

export interface DailyProgress {
  date: string;
  caloriesConsumed: number;
  proteinConsumed: number;
  carbsConsumed: number;
  fatsConsumed: number;
  
  meals: FoodAnalysis[];
  
  weight?: number;
  notes?: string;
  
  workoutCompleted: boolean;
  energyLevel?: number;
  sleepQuality?: number;
}

export interface Streak {
  type: 'daily_log' | 'protein_goal' | 'workout' | 'water_intake';
  currentStreak: number;
  longestStreak: number;
  lastActivityDate: string;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  category: 'nutrition' | 'exercise' | 'consistency' | 'progress' | 'special';
  icon: string;
  unlockedAt?: string;
  progress: number;
  requirement: number;
}

export interface HydrationLog {
  id: string;
  timestamp: string;
  amount: number;
  type: 'water' | 'coffee' | 'tea' | 'other';
}

export interface WeeklyInsight {
  id: string;
  weekStart: string;
  weekEnd: string;
  insights: string[];
  patterns: Pattern[];
  recommendations: string[];
  generatedAt: string;
}

export interface Pattern {
  type: 'weight_loss' | 'workout_performance' | 'meal_timing' | 'consistency' | 'sleep_impact';
  description: string;
  impact: 'positive' | 'negative' | 'neutral';
  actionable: string;
}

export interface BodyRecompositionPrediction {
  currentWeight: number;
  currentBodyFat?: number;
  predictions: {
    weeks: 4 | 8 | 12;
    predictedWeight: number;
    predictedBodyFat?: number;
    muscleMassChange: number;
    fatLossProjection: number;
    description: string;
  }[];
  generatedAt: string;
}

export interface Supplement {
  id: string;
  name: string;
  dosage: string;
  timing: 'morning' | 'pre_workout' | 'post_workout' | 'evening' | 'before_bed';
  purpose: string;
  cost: number;
  effectiveness?: number;
  startDate: string;
  notes?: string;
}

export interface SupplementAnalysis {
  id: string;
  timestamp: string;
  supplements: Supplement[];
  overallRating: number;
  synergies: { supplements: string[]; effect: string }[];
  conflicts: { supplements: string[]; issue: string; severity: 'minor' | 'moderate' | 'severe' }[];
  timingRecommendations: { supplement: string; optimalTime: string; reason: string }[];
  dosageOptimization: { supplement: string; currentDose: string; recommendedDose: string; reason: string }[];
  costEffectiveness: string;
  recommendations: string[];
  toAdd: string[];
  toRemove: string[];
}

export interface WorkoutRoutine {
  id: string;
  name: string;
  splitType: 'push_pull_legs' | 'upper_lower' | 'full_body' | 'bro_split' | 'custom';
  workouts: WorkoutDay[];
  progression: string;
  deloadProtocol: string;
  notes: string[];
  createdAt: string;
  isActive: boolean;
}

export interface WorkoutDay {
  dayName: string;
  exercises: WorkoutExercise[];
  estimatedDuration: number;
}

export interface WorkoutExercise {
  name: string;
  sets: number;
  reps: string;
  weight?: number;
  restTime: number;
  muscleGroups: string[];
  notes?: string;
}

export interface WorkoutLog {
  id: string;
  routineId?: string;
  workoutDayName?: string;
  timestamp: string;
  exercises: CompletedExercise[];
  duration: number;
  notes?: string;
  energyLevel: number;
  performanceRating: number;
}

export interface CompletedExercise {
  name: string;
  sets: CompletedSet[];
  notes?: string;
}

export interface CompletedSet {
  reps: number;
  weight: number;
  completed: boolean;
}

export interface MealTimingPlan {
  id: string;
  generatedAt: string;
  mealWindows: MealWindow[];
  fastingWindow: { start: string; end: string; duration: number };
  preWorkoutTiming: string;
  postWorkoutTiming: string;
  insights: string[];
  expectedBenefits: string[];
}

export interface MealWindow {
  meal: 'breakfast' | 'lunch' | 'dinner' | 'pre_workout' | 'post_workout' | 'snack';
  optimalTime: string;
  macroFocus: { protein: number; carbs: number; fats: number };
  reason: string;
}

export interface MealPrepPlan {
  id: string;
  generatedAt: string;
  totalPrepTime: number;
  totalCost: number;
  groceryList: GroceryItem[];
  recipes: PrepRecipe[];
  mealSchedule: DaySchedule[];
  prepOrder: string[];
  tips: string[];
}

export interface GroceryItem {
  item: string;
  quantity: string;
  estimatedCost: number;
  category: 'protein' | 'carbs' | 'vegetables' | 'fruits' | 'fats' | 'other';
}

export interface PrepRecipe {
  name: string;
  servings: number;
  prepTime: number;
  cookTime: number;
  ingredients: { item: string; quantity: string }[];
  steps: string[];
  macrosPerServing: { calories: number; protein: number; carbs: number; fats: number };
  storageInstructions: string;
  reheatingInstructions: string;
}

export interface DaySchedule {
  day: string;
  meals: { meal: string; recipe: string; portions: number }[];
}

export interface PlateauAnalysis {
  id: string;
  analyzedAt: string;
  plateauDetected: boolean;
  plateauType: 'weight' | 'strength' | 'both' | 'none';
  plateauDuration: number;
  possibleCauses: { cause: string; likelihood: 'high' | 'medium' | 'low'; evidence: string }[];
  interventions: PlateauIntervention[];
  recommendations: string[];
  preventionStrategies: string[];
}

export interface PlateauIntervention {
  name: string;
  description: string;
  duration: string;
  steps: string[];
  expectedOutcome: string;
}
