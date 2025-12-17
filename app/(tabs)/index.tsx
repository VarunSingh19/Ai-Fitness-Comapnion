import { router } from 'expo-router';
import React, { useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Camera, Dumbbell, Flame, Droplet, Award } from 'lucide-react-native';

import { useApp } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';

export default function HomeScreen() {
  const { profile, isLoading, hasApiKey, todayProgress, streaks, todayHydration, achievements, addHydration } = useApp();

  useEffect(() => {
    if (!isLoading && (!profile?.onboardingComplete || !hasApiKey)) {
      router.replace('/onboarding');
    }
  }, [profile, isLoading, hasApiKey]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (!profile) {
    return null;
  }

  const caloriesPercentage = (todayProgress.caloriesConsumed / profile.dailyCalories) * 100;
  const proteinPercentage = (todayProgress.proteinConsumed / profile.dailyProtein) * 100;
  const carbsPercentage = (todayProgress.carbsConsumed / profile.dailyCarbs) * 100;
  const fatsPercentage = (todayProgress.fatsConsumed / profile.dailyFats) * 100;
  
  const hydrationGoal = Math.round(profile.weight * 35);
  const hydrationPercentage = (todayHydration / hydrationGoal) * 100;
  
  const nextAchievement = achievements.find(a => !a.unlockedAt && a.progress > 0);
  
  const handleQuickHydration = async () => {
    try {
      await addHydration({
        id: Date.now().toString(),
        timestamp: new Date().toISOString(),
        amount: 250,
        type: 'water',
      });
    } catch (error) {
      console.error('Error adding hydration:', error);
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[theme.colors.background, theme.colors.surface]}
        style={styles.gradient}
      />
      
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View>
              <Text style={styles.greeting}>Welcome back,</Text>
              <Text style={styles.name}>{profile.name || 'Champion'}</Text>
            </View>
            <View style={styles.streakBadge}>
              <Flame size={20} color={theme.colors.warning} />
              <Text style={styles.streakText}>
                {streaks.find(s => s.type === 'daily_log')?.currentStreak || 0}
              </Text>
            </View>
          </View>

          <View style={styles.caloriesCard}>
            <View style={styles.caloriesHeader}>
              <Text style={styles.caloriesLabel}>Today&apos;s Calories</Text>
              <Text style={styles.caloriesGoal}>
                {todayProgress.caloriesConsumed} / {profile.dailyCalories}
              </Text>
            </View>
            
            <View style={styles.caloriesProgressContainer}>
              <View style={styles.caloriesProgressBg}>
                <LinearGradient
                  colors={[theme.colors.primary, theme.colors.secondary]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.caloriesProgressFill, { width: `${Math.min(caloriesPercentage, 100)}%` }]}
                />
              </View>
            </View>

            <View style={styles.macrosGrid}>
              <MacroCard
                label="Protein"
                consumed={todayProgress.proteinConsumed}
                target={profile.dailyProtein}
                percentage={proteinPercentage}
                color={theme.colors.protein}
              />
              <MacroCard
                label="Carbs"
                consumed={todayProgress.carbsConsumed}
                target={profile.dailyCarbs}
                percentage={carbsPercentage}
                color={theme.colors.carbs}
              />
              <MacroCard
                label="Fats"
                consumed={todayProgress.fatsConsumed}
                target={profile.dailyFats}
                percentage={fatsPercentage}
                color={theme.colors.fats}
              />
            </View>
          </View>

          <View style={styles.hydrationCard}>
            <View style={styles.hydrationHeader}>
              <View style={styles.hydrationHeaderLeft}>
                <Droplet size={20} color={theme.colors.info} />
                <Text style={styles.hydrationTitle}>Water Intake</Text>
              </View>
              <Text style={styles.hydrationAmount}>
                {todayHydration}ml / {hydrationGoal}ml
              </Text>
            </View>
            <View style={styles.hydrationProgressBg}>
              <LinearGradient
                colors={[theme.colors.info, theme.colors.secondary]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.hydrationProgressFill, { width: `${Math.min(hydrationPercentage, 100)}%` }]}
              />
            </View>
            <TouchableOpacity style={styles.quickAddWater} onPress={handleQuickHydration}>
              <Droplet size={16} color={theme.colors.text} />
              <Text style={styles.quickAddWaterText}>+250ml</Text>
            </TouchableOpacity>
          </View>

          {nextAchievement && (
            <TouchableOpacity 
              style={styles.achievementPreview}
              onPress={() => router.push('/(tabs)/progress')}
            >
              <View style={styles.achievementPreviewLeft}>
                <Text style={styles.achievementPreviewIcon}>{nextAchievement.icon}</Text>
                <View style={styles.achievementPreviewInfo}>
                  <Text style={styles.achievementPreviewName}>{nextAchievement.name}</Text>
                  <View style={styles.achievementPreviewBar}>
                    <View 
                      style={[
                        styles.achievementPreviewFill,
                        { width: `${(nextAchievement.progress / nextAchievement.requirement) * 100}%` }
                      ]} 
                    />
                  </View>
                  <Text style={styles.achievementPreviewProgress}>
                    {nextAchievement.progress}/{nextAchievement.requirement}
                  </Text>
                </View>
              </View>
              <Award size={20} color={theme.colors.warning} />
            </TouchableOpacity>
          )}

          <View style={styles.quickActions}>
            <Text style={styles.sectionTitle}>Quick Actions</Text>
            <View style={styles.actionGrid}>
              <TouchableOpacity 
                style={styles.actionCard}
                onPress={() => router.push('/analyze-meal')}
              >
                <View style={[styles.actionIcon, { backgroundColor: theme.colors.primary + '20' }]}>
                  <Camera size={28} color={theme.colors.primary} />
                </View>
                <Text style={styles.actionTitle}>Scan Meal</Text>
                <Text style={styles.actionSubtitle}>AI analysis</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.actionCard}
                onPress={() => router.push('/(tabs)/scan')}
              >
                <View style={[styles.actionIcon, { backgroundColor: theme.colors.accent + '20' }]}>
                  <Dumbbell size={28} color={theme.colors.accent} />
                </View>
                <Text style={styles.actionTitle}>Log Workout</Text>
                <Text style={styles.actionSubtitle}>Form check</Text>
              </TouchableOpacity>
            </View>
          </View>

          {todayProgress.meals.length > 0 && (
            <View style={styles.todayMeals}>
              <Text style={styles.sectionTitle}>Today&apos;s Meals</Text>
              {todayProgress.meals.map((meal, index) => (
                <View key={meal.id} style={styles.mealCard}>
                  <View style={styles.mealHeader}>
                    <Text style={styles.mealType}>{meal.mealType.replace('_', ' ')}</Text>
                    <Text style={styles.mealCalories}>{meal.calories} cal</Text>
                  </View>
                  <Text style={styles.mealItems} numberOfLines={2}>
                    {meal.foodItems.join(', ')}
                  </Text>
                  <View style={styles.mealMacros}>
                    <Text style={styles.mealMacroText}>P: {meal.protein}g</Text>
                    <Text style={styles.mealMacroText}>C: {meal.carbs}g</Text>
                    <Text style={styles.mealMacroText}>F: {meal.fats}g</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

interface MacroCardProps {
  label: string;
  consumed: number;
  target: number;
  percentage: number;
  color: string;
}

const MacroCard: React.FC<MacroCardProps> = ({ label, consumed, target, percentage, color }) => (
  <View style={styles.macroCard}>
    <View style={styles.macroProgressBg}>
      <View 
        style={[
          styles.macroProgressFill, 
          { width: `${Math.min(percentage, 100)}%`, backgroundColor: color }
        ]} 
      />
    </View>
    <Text style={styles.macroLabel}>{label}</Text>
    <Text style={styles.macroValue}>
      {Math.round(consumed)}<Text style={styles.macroTarget}>/{target}g</Text>
    </Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  gradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  safeArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xxl,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
  },
  
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  greeting: {
    fontSize: theme.fontSize.base,
    color: theme.colors.textSecondary,
    fontWeight: theme.fontWeight.medium,
  },
  name: {
    fontSize: theme.fontSize.xxxl,
    color: theme.colors.text,
    fontWeight: theme.fontWeight.bold,
    marginTop: 4,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.surfaceLight,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: theme.borderRadius.full,
  },
  streakText: {
    fontSize: theme.fontSize.lg,
    color: theme.colors.text,
    fontWeight: theme.fontWeight.bold,
  },
  
  caloriesCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
    ...theme.shadows.md,
  },
  caloriesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  caloriesLabel: {
    fontSize: theme.fontSize.lg,
    color: theme.colors.textSecondary,
    fontWeight: theme.fontWeight.semibold,
  },
  caloriesGoal: {
    fontSize: theme.fontSize.xl,
    color: theme.colors.text,
    fontWeight: theme.fontWeight.bold,
  },
  caloriesProgressContainer: {
    marginBottom: theme.spacing.lg,
  },
  caloriesProgressBg: {
    height: 12,
    backgroundColor: theme.colors.surfaceLight,
    borderRadius: theme.borderRadius.full,
    overflow: 'hidden',
  },
  caloriesProgressFill: {
    height: '100%',
    borderRadius: theme.borderRadius.full,
  },
  
  macrosGrid: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  macroCard: {
    flex: 1,
    backgroundColor: theme.colors.surfaceLight,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.sm,
  },
  macroProgressBg: {
    height: 4,
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.full,
    overflow: 'hidden',
    marginBottom: theme.spacing.sm,
  },
  macroProgressFill: {
    height: '100%',
    borderRadius: theme.borderRadius.full,
  },
  macroLabel: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textSecondary,
    fontWeight: theme.fontWeight.medium,
    marginBottom: 2,
  },
  macroValue: {
    fontSize: theme.fontSize.lg,
    color: theme.colors.text,
    fontWeight: theme.fontWeight.bold,
  },
  macroTarget: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textTertiary,
    fontWeight: theme.fontWeight.normal,
  },
  
  quickActions: {
    marginBottom: theme.spacing.lg,
  },
  sectionTitle: {
    fontSize: theme.fontSize.xl,
    color: theme.colors.text,
    fontWeight: theme.fontWeight.bold,
    marginBottom: theme.spacing.md,
  },
  actionGrid: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  actionCard: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    alignItems: 'center',
    ...theme.shadows.sm,
  },
  actionIcon: {
    width: 56,
    height: 56,
    borderRadius: theme.borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.sm,
  },
  actionTitle: {
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
    fontWeight: theme.fontWeight.semibold,
    marginBottom: 4,
  },
  actionSubtitle: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textSecondary,
  },
  
  todayMeals: {
    marginBottom: theme.spacing.lg,
  },
  mealCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  mealHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  mealType: {
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
    fontWeight: theme.fontWeight.semibold,
    textTransform: 'capitalize',
  },
  mealCalories: {
    fontSize: theme.fontSize.base,
    color: theme.colors.primary,
    fontWeight: theme.fontWeight.bold,
  },
  mealItems: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
  },
  mealMacros: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  mealMacroText: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textTertiary,
    fontWeight: theme.fontWeight.medium,
  },
  
  hydrationCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    ...theme.shadows.sm,
  },
  hydrationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  hydrationHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  hydrationTitle: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
  },
  hydrationAmount: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.medium,
    color: theme.colors.textSecondary,
  },
  hydrationProgressBg: {
    height: 8,
    backgroundColor: theme.colors.surfaceLight,
    borderRadius: theme.borderRadius.full,
    overflow: 'hidden',
    marginBottom: theme.spacing.sm,
  },
  hydrationProgressFill: {
    height: '100%',
    borderRadius: theme.borderRadius.full,
  },
  quickAddWater: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    backgroundColor: theme.colors.info + '20',
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.sm,
  },
  quickAddWaterText: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
  },
  
  achievementPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    ...theme.shadows.sm,
  },
  achievementPreviewLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    flex: 1,
  },
  achievementPreviewIcon: {
    fontSize: 32,
  },
  achievementPreviewInfo: {
    flex: 1,
  },
  achievementPreviewName: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  achievementPreviewBar: {
    height: 4,
    backgroundColor: theme.colors.surfaceLight,
    borderRadius: theme.borderRadius.full,
    overflow: 'hidden',
    marginBottom: theme.spacing.xs,
  },
  achievementPreviewFill: {
    height: '100%',
    backgroundColor: theme.colors.warning,
    borderRadius: theme.borderRadius.full,
  },
  achievementPreviewProgress: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textTertiary,
  },
});
