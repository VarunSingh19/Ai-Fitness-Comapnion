import { router } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X, Clock, Sparkles } from 'lucide-react-native';
import { useMutation } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';

import { theme } from '@/constants/theme';
import { useApp } from '@/contexts/AppContext';
import { optimizeMealTiming, initializeGemini } from '@/utils/gemini';

export default function MealTimingScreen() {
  const { profile, apiKey, meals, workoutRoutines, saveMealTimingPlan, mealTimingPlans } = useApp();
  const [plan, setPlan] = useState<any>(null);

  const generatePlanMutation = useMutation({
    mutationFn: async () => {
      if (!apiKey || !profile) throw new Error('API key or profile not available');
      initializeGemini(apiKey);
      
      const workoutSchedule = workoutRoutines[0]?.workouts.map((w: any) => ({
        day: w.dayName,
        time: '18:00',
      })) || [];
      
      const result = await optimizeMealTiming(profile, workoutSchedule, meals.slice(0, 14));
      return result;
    },
    onSuccess: async (data) => {
      setPlan(data);
      await saveMealTimingPlan({
        id: Date.now().toString(),
        generatedAt: new Date().toISOString(),
        mealWindows: data.mealWindows,
        fastingWindow: data.fastingWindow,
        preWorkoutTiming: data.preWorkoutTiming,
        postWorkoutTiming: data.postWorkoutTiming,
        insights: data.insights,
        expectedBenefits: data.expectedBenefits,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
    onError: () => {
      Alert.alert('Error', 'Failed to generate meal timing plan');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  const latestPlan = mealTimingPlans[0] || plan;

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <X size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Meal Timing Optimizer</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.infoCard}>
            <Clock size={24} color={theme.colors.accent} />
            <Text style={styles.infoText}>
              Get AI-powered meal timing recommendations based on your workout schedule and goals
            </Text>
          </View>

          {!latestPlan ? (
            <TouchableOpacity
              style={styles.generateButton}
              onPress={() => generatePlanMutation.mutate()}
              disabled={generatePlanMutation.isPending}
            >
              {generatePlanMutation.isPending ? (
                <ActivityIndicator color={theme.colors.text} />
              ) : (
                <>
                  <Sparkles size={20} color={theme.colors.text} />
                  <Text style={styles.generateButtonText}>Generate Meal Timing Plan</Text>
                </>
              )}
            </TouchableOpacity>
          ) : (
            <>
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>⏰ Optimal Meal Windows</Text>
                {latestPlan.mealWindows.map((window: any, idx: number) => (
                  <View key={idx} style={styles.mealWindowCard}>
                    <View style={styles.mealWindowHeader}>
                      <Text style={styles.mealWindowTime}>{window.optimalTime}</Text>
                      <Text style={styles.mealWindowType}>{window.meal.replace('_', ' ')}</Text>
                    </View>
                    <Text style={styles.mealWindowReason}>{window.reason}</Text>
                    <View style={styles.macroFocusRow}>
                      <View style={styles.macroFocusItem}>
                        <Text style={styles.macroFocusLabel}>P: {window.macroFocus.protein}%</Text>
                      </View>
                      <View style={styles.macroFocusItem}>
                        <Text style={styles.macroFocusLabel}>C: {window.macroFocus.carbs}%</Text>
                      </View>
                      <View style={styles.macroFocusItem}>
                        <Text style={styles.macroFocusLabel}>F: {window.macroFocus.fats}%</Text>
                      </View>
                    </View>
                  </View>
                ))}
              </View>

              {latestPlan.fastingWindow && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>🌙 Fasting Window</Text>
                  <View style={styles.fastingCard}>
                    <Text style={styles.fastingText}>
                      {latestPlan.fastingWindow.start} - {latestPlan.fastingWindow.end}
                    </Text>
                    <Text style={styles.fastingDuration}>
                      {latestPlan.fastingWindow.duration} hours
                    </Text>
                  </View>
                </View>
              )}

              {latestPlan.insights?.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>💡 Insights</Text>
                  {latestPlan.insights.map((insight: string, idx: number) => (
                    <Text key={idx} style={styles.insightText}>• {insight}</Text>
                  ))}
                </View>
              )}

              {latestPlan.expectedBenefits?.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>✨ Expected Benefits</Text>
                  {latestPlan.expectedBenefits.map((benefit: string, idx: number) => (
                    <Text key={idx} style={styles.benefitText}>• {benefit}</Text>
                  ))}
                </View>
              )}

              <TouchableOpacity
                style={styles.regenerateButton}
                onPress={() => generatePlanMutation.mutate()}
                disabled={generatePlanMutation.isPending}
              >
                <Text style={styles.regenerateButtonText}>Regenerate Plan</Text>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  backButton: {
    padding: theme.spacing.xs,
  },
  headerTitle: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: theme.spacing.md,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  infoText: {
    flex: 1,
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    lineHeight: 20,
  },
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.accent,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
  },
  generateButtonText: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  section: {
    marginBottom: theme.spacing.lg,
  },
  sectionTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  mealWindowCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  mealWindowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  mealWindowTime: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.accent,
  },
  mealWindowType: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
    textTransform: 'capitalize',
  },
  mealWindowReason: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
    lineHeight: 20,
  },
  macroFocusRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  macroFocusItem: {
    flex: 1,
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.xs,
    alignItems: 'center',
  },
  macroFocusLabel: {
    fontSize: theme.fontSize.xs,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textSecondary,
  },
  fastingCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    alignItems: 'center',
  },
  fastingText: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  fastingDuration: {
    fontSize: theme.fontSize.base,
    color: theme.colors.textSecondary,
  },
  insightText: {
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
    lineHeight: 22,
    marginBottom: theme.spacing.xs,
  },
  benefitText: {
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
    lineHeight: 22,
    marginBottom: theme.spacing.xs,
  },
  regenerateButton: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  regenerateButtonText: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textSecondary,
  },
});
