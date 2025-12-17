import createContextHook from '@nkzw/create-context-hook';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useState, useMemo } from 'react';
import { format } from 'date-fns';

import type { UserProfile, FoodAnalysis, DailyProgress, Streak, ExerciseAnalysis, HydrationLog, WeeklyInsight, Achievement, Supplement, WorkoutRoutine, WorkoutLog, MealTimingPlan, MealPrepPlan, PlateauAnalysis } from '@/types';

const STORAGE_KEYS = {
  USER_PROFILE: 'user_profile',
  API_KEY: 'gemini_api_key',
  MEALS: 'meals',
  EXERCISES: 'exercises',
  STREAKS: 'streaks',
  HYDRATION: 'hydration_logs',
  INSIGHTS: 'weekly_insights',
  ACHIEVEMENTS: 'achievements',
  DAILY_LOGS: 'daily_logs',
  SUPPLEMENTS: 'supplements',
  WORKOUT_ROUTINES: 'workout_routines',
  WORKOUT_LOGS: 'workout_logs',
  MEAL_TIMING_PLANS: 'meal_timing_plans',
  MEAL_PREP_PLANS: 'meal_prep_plans',
  PLATEAU_ANALYSIS: 'plateau_analysis',
};

const calculateMacros = (profile: Partial<UserProfile>) => {
  const { weight = 70, activityLevel = 'moderate', goals = [] } = profile;
  
  let bmr = 10 * weight + 6.25 * 170 - 5 * 25;
  const activityMultipliers = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    very_active: 1.725,
    extreme: 1.9,
  };
  
  const tdee = bmr * activityMultipliers[activityLevel];
  
  let calories = tdee;
  if (goals.includes('weight_loss')) {
    calories = tdee - 500;
  } else if (goals.includes('muscle_gain')) {
    calories = tdee + 300;
  }
  
  const proteinPerKg = goals.includes('muscle_gain') ? 2.2 : 1.8;
  const protein = Math.round(weight * proteinPerKg);
  const fats = Math.round((calories * 0.25) / 9);
  const carbs = Math.round((calories - (protein * 4) - (fats * 9)) / 4);
  
  return {
    dailyCalories: Math.round(calories),
    dailyProtein: protein,
    dailyCarbs: carbs,
    dailyFats: fats,
  };
};

const initializeAchievements = (): Achievement[] => [
  {
    id: 'first_meal',
    name: 'First Steps',
    description: 'Log your first meal',
    category: 'nutrition',
    icon: '🍽️',
    progress: 0,
    requirement: 1,
  },
  {
    id: 'protein_week',
    name: 'Protein Champion',
    description: 'Hit protein goal 7 days in a row',
    category: 'consistency',
    icon: '🏆',
    progress: 0,
    requirement: 7,
  },
  {
    id: 'workout_streak',
    name: 'Gym Warrior',
    description: 'Complete 10 workouts',
    category: 'exercise',
    icon: '💪',
    progress: 0,
    requirement: 10,
  },
  {
    id: 'hydration_master',
    name: 'Hydration Master',
    description: 'Hit water goal 14 days in a row',
    category: 'consistency',
    icon: '💧',
    progress: 0,
    requirement: 14,
  },
  {
    id: 'weight_loss_5',
    name: 'First Milestone',
    description: 'Lose 5kg',
    category: 'progress',
    icon: '📉',
    progress: 0,
    requirement: 5,
  },
  {
    id: 'consistent_logger',
    name: 'Dedicated Tracker',
    description: 'Log meals for 30 days straight',
    category: 'consistency',
    icon: '📱',
    progress: 0,
    requirement: 30,
  },
];

export const [AppProvider, useApp] = createContextHook(() => {
  const [hasApiKey, setHasApiKey] = useState<boolean>(false);
  
  const profileQuery = useQuery({
    queryKey: ['userProfile'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(STORAGE_KEYS.USER_PROFILE);
      return stored ? JSON.parse(stored) as UserProfile : null;
    },
  });

  const apiKeyQuery = useQuery({
    queryKey: ['apiKey'],
    queryFn: async () => {
      const key = await AsyncStorage.getItem(STORAGE_KEYS.API_KEY);
      setHasApiKey(!!key);
      return key;
    },
  });

  const mealsQuery = useQuery({
    queryKey: ['meals'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(STORAGE_KEYS.MEALS);
      return stored ? JSON.parse(stored) as FoodAnalysis[] : [];
    },
  });

  const exercisesQuery = useQuery({
    queryKey: ['exercises'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(STORAGE_KEYS.EXERCISES);
      return stored ? JSON.parse(stored) as ExerciseAnalysis[] : [];
    },
  });

  const streaksQuery = useQuery({
    queryKey: ['streaks'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(STORAGE_KEYS.STREAKS);
      return stored ? JSON.parse(stored) as Streak[] : [
        { type: 'daily_log', currentStreak: 0, longestStreak: 0, lastActivityDate: '' },
        { type: 'protein_goal', currentStreak: 0, longestStreak: 0, lastActivityDate: '' },
        { type: 'workout', currentStreak: 0, longestStreak: 0, lastActivityDate: '' },
        { type: 'water_intake', currentStreak: 0, longestStreak: 0, lastActivityDate: '' },
      ];
    },
  });

  const hydrationQuery = useQuery({
    queryKey: ['hydration'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(STORAGE_KEYS.HYDRATION);
      return stored ? JSON.parse(stored) as HydrationLog[] : [];
    },
  });

  const insightsQuery = useQuery({
    queryKey: ['insights'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(STORAGE_KEYS.INSIGHTS);
      return stored ? JSON.parse(stored) as WeeklyInsight[] : [];
    },
  });

  const achievementsQuery = useQuery({
    queryKey: ['achievements'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(STORAGE_KEYS.ACHIEVEMENTS);
      return stored ? JSON.parse(stored) as Achievement[] : initializeAchievements();
    },
  });

  const dailyLogsQuery = useQuery({
    queryKey: ['dailyLogs'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(STORAGE_KEYS.DAILY_LOGS);
      return stored ? JSON.parse(stored) as DailyProgress[] : [];
    },
  });

  const supplementsQuery = useQuery({
    queryKey: ['supplements'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(STORAGE_KEYS.SUPPLEMENTS);
      return stored ? JSON.parse(stored) as Supplement[] : [];
    },
  });

  const workoutRoutinesQuery = useQuery({
    queryKey: ['workoutRoutines'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(STORAGE_KEYS.WORKOUT_ROUTINES);
      return stored ? JSON.parse(stored) as WorkoutRoutine[] : [];
    },
  });

  const workoutLogsQuery = useQuery({
    queryKey: ['workoutLogs'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(STORAGE_KEYS.WORKOUT_LOGS);
      return stored ? JSON.parse(stored) as WorkoutLog[] : [];
    },
  });

  const mealTimingPlansQuery = useQuery({
    queryKey: ['mealTimingPlans'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(STORAGE_KEYS.MEAL_TIMING_PLANS);
      return stored ? JSON.parse(stored) as MealTimingPlan[] : [];
    },
  });

  const mealPrepPlansQuery = useQuery({
    queryKey: ['mealPrepPlans'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(STORAGE_KEYS.MEAL_PREP_PLANS);
      return stored ? JSON.parse(stored) as MealPrepPlan[] : [];
    },
  });

  const plateauAnalysisQuery = useQuery({
    queryKey: ['plateauAnalysis'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(STORAGE_KEYS.PLATEAU_ANALYSIS);
      return stored ? JSON.parse(stored) as PlateauAnalysis[] : [];
    },
  });

  const saveProfileMutation = useMutation({
    mutationFn: async (profile: UserProfile) => {
      await AsyncStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(profile));
      return profile;
    },
    onSuccess: () => {
      profileQuery.refetch();
    },
  });

  const saveApiKeyMutation = useMutation({
    mutationFn: async (key: string) => {
      await AsyncStorage.setItem(STORAGE_KEYS.API_KEY, key);
      setHasApiKey(true);
      return key;
    },
    onSuccess: () => {
      apiKeyQuery.refetch();
    },
  });

  const addMealMutation = useMutation({
    mutationFn: async (meal: FoodAnalysis) => {
      const current = mealsQuery.data || [];
      const updated = [...current, meal];
      await AsyncStorage.setItem(STORAGE_KEYS.MEALS, JSON.stringify(updated));
      return updated;
    },
    onSuccess: () => {
      mealsQuery.refetch();
    },
  });

  const addExerciseMutation = useMutation({
    mutationFn: async (exercise: ExerciseAnalysis) => {
      const current = exercisesQuery.data || [];
      const updated = [...current, exercise];
      await AsyncStorage.setItem(STORAGE_KEYS.EXERCISES, JSON.stringify(updated));
      return updated;
    },
    onSuccess: () => {
      exercisesQuery.refetch();
    },
  });

  const updateStreakMutation = useMutation({
    mutationFn: async ({ type, increment }: { type: Streak['type']; increment: boolean }) => {
      const current = streaksQuery.data || [];
      const today = format(new Date(), 'yyyy-MM-dd');
      
      const updated = current.map(streak => {
        if (streak.type !== type) return streak;
        
        if (increment) {
          const newCurrent = streak.currentStreak + 1;
          return {
            ...streak,
            currentStreak: newCurrent,
            longestStreak: Math.max(newCurrent, streak.longestStreak),
            lastActivityDate: today,
          };
        }
        
        return streak;
      });
      
      await AsyncStorage.setItem(STORAGE_KEYS.STREAKS, JSON.stringify(updated));
      return updated;
    },
    onSuccess: () => {
      streaksQuery.refetch();
    },
  });

  const addHydrationMutation = useMutation({
    mutationFn: async (log: HydrationLog) => {
      const current = hydrationQuery.data || [];
      const updated = [...current, log];
      await AsyncStorage.setItem(STORAGE_KEYS.HYDRATION, JSON.stringify(updated));
      return updated;
    },
    onSuccess: () => {
      hydrationQuery.refetch();
    },
  });

  const saveDailyLogMutation = useMutation({
    mutationFn: async (log: DailyProgress) => {
      const current = dailyLogsQuery.data || [];
      const existing = current.findIndex(l => l.date === log.date);
      let updated: DailyProgress[];
      
      if (existing >= 0) {
        updated = [...current];
        updated[existing] = log;
      } else {
        updated = [...current, log];
      }
      
      await AsyncStorage.setItem(STORAGE_KEYS.DAILY_LOGS, JSON.stringify(updated));
      return updated;
    },
    onSuccess: () => {
      dailyLogsQuery.refetch();
    },
  });

  const saveInsightMutation = useMutation({
    mutationFn: async (insight: WeeklyInsight) => {
      const current = insightsQuery.data || [];
      const updated = [insight, ...current].slice(0, 12);
      await AsyncStorage.setItem(STORAGE_KEYS.INSIGHTS, JSON.stringify(updated));
      return updated;
    },
    onSuccess: () => {
      insightsQuery.refetch();
    },
  });

  const updateAchievementMutation = useMutation({
    mutationFn: async (achievement: Achievement) => {
      const current = achievementsQuery.data || [];
      const existing = current.findIndex(a => a.id === achievement.id);
      let updated: Achievement[];
      
      if (existing >= 0) {
        updated = [...current];
        updated[existing] = achievement;
      } else {
        updated = [...current, achievement];
      }
      
      await AsyncStorage.setItem(STORAGE_KEYS.ACHIEVEMENTS, JSON.stringify(updated));
      return updated;
    },
    onSuccess: () => {
      achievementsQuery.refetch();
    },
  });

  const addSupplementMutation = useMutation({
    mutationFn: async (supplement: Supplement) => {
      const current = supplementsQuery.data || [];
      const updated = [...current, supplement];
      await AsyncStorage.setItem(STORAGE_KEYS.SUPPLEMENTS, JSON.stringify(updated));
      return updated;
    },
    onSuccess: () => {
      supplementsQuery.refetch();
    },
  });

  const updateSupplementMutation = useMutation({
    mutationFn: async (supplement: Supplement) => {
      const current = supplementsQuery.data || [];
      const existing = current.findIndex(s => s.id === supplement.id);
      let updated: Supplement[];
      
      if (existing >= 0) {
        updated = [...current];
        updated[existing] = supplement;
      } else {
        updated = [...current, supplement];
      }
      
      await AsyncStorage.setItem(STORAGE_KEYS.SUPPLEMENTS, JSON.stringify(updated));
      return updated;
    },
    onSuccess: () => {
      supplementsQuery.refetch();
    },
  });

  const deleteSupplementMutation = useMutation({
    mutationFn: async (id: string) => {
      const current = supplementsQuery.data || [];
      const updated = current.filter(s => s.id !== id);
      await AsyncStorage.setItem(STORAGE_KEYS.SUPPLEMENTS, JSON.stringify(updated));
      return updated;
    },
    onSuccess: () => {
      supplementsQuery.refetch();
    },
  });

  const saveWorkoutRoutineMutation = useMutation({
    mutationFn: async (routine: WorkoutRoutine) => {
      const current = workoutRoutinesQuery.data || [];
      const existing = current.findIndex(r => r.id === routine.id);
      let updated: WorkoutRoutine[];
      
      if (existing >= 0) {
        updated = [...current];
        updated[existing] = routine;
      } else {
        updated = [...current, routine];
      }
      
      await AsyncStorage.setItem(STORAGE_KEYS.WORKOUT_ROUTINES, JSON.stringify(updated));
      return updated;
    },
    onSuccess: () => {
      workoutRoutinesQuery.refetch();
    },
  });

  const addWorkoutLogMutation = useMutation({
    mutationFn: async (log: WorkoutLog) => {
      const current = workoutLogsQuery.data || [];
      const updated = [...current, log];
      await AsyncStorage.setItem(STORAGE_KEYS.WORKOUT_LOGS, JSON.stringify(updated));
      return updated;
    },
    onSuccess: () => {
      workoutLogsQuery.refetch();
    },
  });

  const saveMealTimingPlanMutation = useMutation({
    mutationFn: async (plan: MealTimingPlan) => {
      const current = mealTimingPlansQuery.data || [];
      const updated = [plan, ...current].slice(0, 5);
      await AsyncStorage.setItem(STORAGE_KEYS.MEAL_TIMING_PLANS, JSON.stringify(updated));
      return updated;
    },
    onSuccess: () => {
      mealTimingPlansQuery.refetch();
    },
  });

  const saveMealPrepPlanMutation = useMutation({
    mutationFn: async (plan: MealPrepPlan) => {
      const current = mealPrepPlansQuery.data || [];
      const updated = [plan, ...current].slice(0, 10);
      await AsyncStorage.setItem(STORAGE_KEYS.MEAL_PREP_PLANS, JSON.stringify(updated));
      return updated;
    },
    onSuccess: () => {
      mealPrepPlansQuery.refetch();
    },
  });

  const savePlateauAnalysisMutation = useMutation({
    mutationFn: async (analysis: PlateauAnalysis) => {
      const current = plateauAnalysisQuery.data || [];
      const updated = [analysis, ...current].slice(0, 5);
      await AsyncStorage.setItem(STORAGE_KEYS.PLATEAU_ANALYSIS, JSON.stringify(updated));
      return updated;
    },
    onSuccess: () => {
      plateauAnalysisQuery.refetch();
    },
  });

  const todayProgress = useMemo((): DailyProgress => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const todayMeals = (mealsQuery.data || []).filter(
      meal => format(new Date(meal.timestamp), 'yyyy-MM-dd') === today
    );
    
    const totals = todayMeals.reduce(
      (acc, meal) => ({
        caloriesConsumed: acc.caloriesConsumed + meal.calories,
        proteinConsumed: acc.proteinConsumed + meal.protein,
        carbsConsumed: acc.carbsConsumed + meal.carbs,
        fatsConsumed: acc.fatsConsumed + meal.fats,
      }),
      { caloriesConsumed: 0, proteinConsumed: 0, carbsConsumed: 0, fatsConsumed: 0 }
    );
    
    return {
      date: today,
      ...totals,
      meals: todayMeals,
      workoutCompleted: false,
    };
  }, [mealsQuery.data]);

  const todayHydration = useMemo(() => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const todayLogs = (hydrationQuery.data || []).filter(
      log => format(new Date(log.timestamp), 'yyyy-MM-dd') === today
    );
    return todayLogs.reduce((sum, log) => sum + log.amount, 0);
  }, [hydrationQuery.data]);

  return {
    profile: profileQuery.data || null,
    apiKey: apiKeyQuery.data || null,
    hasApiKey,
    meals: mealsQuery.data || [],
    exercises: exercisesQuery.data || [],
    streaks: streaksQuery.data || [],
    hydrationLogs: hydrationQuery.data || [],
    insights: insightsQuery.data || [],
    achievements: achievementsQuery.data || [],
    dailyLogs: dailyLogsQuery.data || [],
    supplements: supplementsQuery.data || [],
    workoutRoutines: workoutRoutinesQuery.data || [],
    workoutLogs: workoutLogsQuery.data || [],
    mealTimingPlans: mealTimingPlansQuery.data || [],
    mealPrepPlans: mealPrepPlansQuery.data || [],
    plateauAnalysis: plateauAnalysisQuery.data || [],
    todayProgress,
    todayHydration,
    
    isLoading: profileQuery.isLoading || apiKeyQuery.isLoading,
    
    saveProfile: (profile: Partial<UserProfile>) => {
      const current = profileQuery.data || {
        id: Date.now().toString(),
        name: '',
        age: 25,
        gender: 'other' as const,
        height: 170,
        weight: 70,
        targetWeight: 65,
        activityLevel: 'moderate' as const,
        goals: [],
        dietaryPreferences: [],
        allergies: [],
        units: 'metric' as const,
        onboardingComplete: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ...calculateMacros(profile),
      };
      
      const updated: UserProfile = {
        ...current,
        ...profile,
        ...calculateMacros({ ...current, ...profile }),
        updatedAt: new Date().toISOString(),
      };
      
      return saveProfileMutation.mutateAsync(updated);
    },
    
    saveApiKey: (key: string) => saveApiKeyMutation.mutateAsync(key),
    addMeal: (meal: FoodAnalysis) => addMealMutation.mutateAsync(meal),
    addExercise: (exercise: ExerciseAnalysis) => addExerciseMutation.mutateAsync(exercise),
    updateStreak: (type: Streak['type'], increment: boolean) => 
      updateStreakMutation.mutateAsync({ type, increment }),
    addHydration: (log: HydrationLog) => addHydrationMutation.mutateAsync(log),
    saveDailyLog: (log: DailyProgress) => saveDailyLogMutation.mutateAsync(log),
    saveInsight: (insight: WeeklyInsight) => saveInsightMutation.mutateAsync(insight),
    updateAchievement: (achievement: Achievement) => updateAchievementMutation.mutateAsync(achievement),
    addSupplement: (supplement: Supplement) => addSupplementMutation.mutateAsync(supplement),
    updateSupplement: (supplement: Supplement) => updateSupplementMutation.mutateAsync(supplement),
    deleteSupplement: (id: string) => deleteSupplementMutation.mutateAsync(id),
    saveWorkoutRoutine: (routine: WorkoutRoutine) => saveWorkoutRoutineMutation.mutateAsync(routine),
    addWorkoutLog: (log: WorkoutLog) => addWorkoutLogMutation.mutateAsync(log),
    saveMealTimingPlan: (plan: MealTimingPlan) => saveMealTimingPlanMutation.mutateAsync(plan),
    saveMealPrepPlan: (plan: MealPrepPlan) => saveMealPrepPlanMutation.mutateAsync(plan),
    savePlateauAnalysis: (analysis: PlateauAnalysis) => savePlateauAnalysisMutation.mutateAsync(analysis),
  };
});
