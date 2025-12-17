import { router } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X, TrendingUp, Sparkles } from 'lucide-react-native';
import { useMutation } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';

import { theme } from '@/constants/theme';
import { useApp } from '@/contexts/AppContext';
import { predictBodyRecomposition, initializeGemini } from '@/utils/gemini';

export default function BodyRecompScreen() {
  const { profile, apiKey, dailyLogs } = useApp();
  const [prediction, setPrediction] = useState<any>(null);

  const generatePredictionMutation = useMutation({
    mutationFn: async () => {
      if (!apiKey || !profile) throw new Error('API key or profile not available');
      initializeGemini(apiKey);
      const result = await predictBodyRecomposition(profile, dailyLogs);
      return result;
    },
    onSuccess: (data) => {
      setPrediction(data);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
    onError: () => {
      Alert.alert('Error', 'Failed to generate prediction');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <X size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Body Recomposition</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.infoCard}>
            <TrendingUp size={24} color={theme.colors.secondary} />
            <Text style={styles.infoText}>
              AI predicts your body composition changes based on your progress history
            </Text>
          </View>

          {!prediction ? (
            <TouchableOpacity
              style={styles.generateButton}
              onPress={() => generatePredictionMutation.mutate()}
              disabled={generatePredictionMutation.isPending || dailyLogs.length < 7}
            >
              {generatePredictionMutation.isPending ? (
                <ActivityIndicator color={theme.colors.text} />
              ) : (
                <>
                  <Sparkles size={20} color={theme.colors.text} />
                  <Text style={styles.generateButtonText}>
                    {dailyLogs.length < 7 ? 'Need 7+ days of data' : 'Generate Prediction'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          ) : (
            <>
              <View style={styles.currentStatsCard}>
                <Text style={styles.currentStatsTitle}>Current Stats</Text>
                <View style={styles.currentStatsGrid}>
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Weight</Text>
                    <Text style={styles.statValue}>{profile?.weight}kg</Text>
                  </View>
                  {profile?.bodyFatPercentage && (
                    <View style={styles.statItem}>
                      <Text style={styles.statLabel}>Body Fat</Text>
                      <Text style={styles.statValue}>{profile.bodyFatPercentage}%</Text>
                    </View>
                  )}
                </View>
              </View>

              {prediction.predictions?.map((pred: any, idx: number) => (
                <View key={idx} style={styles.predictionCard}>
                  <View style={styles.predictionHeader}>
                    <Text style={styles.predictionWeeks}>{pred.weeks} Weeks</Text>
                  </View>
                  <View style={styles.predictionStats}>
                    <View style={styles.predictionStat}>
                      <Text style={styles.predictionLabel}>Weight</Text>
                      <Text style={styles.predictionValue}>{pred.predictedWeight.toFixed(1)}kg</Text>
                    </View>
                    {pred.predictedBodyFat && (
                      <View style={styles.predictionStat}>
                        <Text style={styles.predictionLabel}>Body Fat</Text>
                        <Text style={styles.predictionValue}>{pred.predictedBodyFat.toFixed(1)}%</Text>
                      </View>
                    )}
                    <View style={styles.predictionStat}>
                      <Text style={styles.predictionLabel}>Muscle Change</Text>
                      <Text style={[styles.predictionValue, { color: pred.muscleMassChange >= 0 ? theme.colors.success : theme.colors.error }]}>
                        {pred.muscleMassChange >= 0 ? '+' : ''}{pred.muscleMassChange.toFixed(1)}kg
                      </Text>
                    </View>
                    <View style={styles.predictionStat}>
                      <Text style={styles.predictionLabel}>Fat Loss</Text>
                      <Text style={[styles.predictionValue, { color: theme.colors.success }]}>
                        {pred.fatLossProjection.toFixed(1)}kg
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.predictionDescription}>{pred.description}</Text>
                </View>
              ))}

              {prediction.recommendations?.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>💡 Recommendations</Text>
                  {prediction.recommendations.map((rec: string, idx: number) => (
                    <Text key={idx} style={styles.recommendationText}>• {rec}</Text>
                  ))}
                </View>
              )}

              <View style={styles.confidenceCard}>
                <Text style={styles.confidenceLabel}>Confidence Level</Text>
                <Text style={styles.confidenceValue}>{prediction.confidence}</Text>
              </View>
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
    backgroundColor: theme.colors.secondary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
  },
  generateButtonText: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  currentStatsCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
  },
  currentStatsTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  currentStatsGrid: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  statValue: {
    fontSize: theme.fontSize.xxl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.primary,
  },
  predictionCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  predictionHeader: {
    marginBottom: theme.spacing.md,
  },
  predictionWeeks: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.accent,
  },
  predictionStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  predictionStat: {
    flex: 1,
    minWidth: '40%',
  },
  predictionLabel: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  predictionValue: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  predictionDescription: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    lineHeight: 20,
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
  recommendationText: {
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
    lineHeight: 22,
    marginBottom: theme.spacing.xs,
  },
  confidenceCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
  },
  confidenceLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  confidenceValue: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.accent,
    textTransform: 'capitalize',
  },
});
