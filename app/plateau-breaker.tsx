import { router } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X, AlertTriangle, Sparkles } from 'lucide-react-native';
import { useMutation } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';

import { theme } from '@/constants/theme';
import { useApp } from '@/contexts/AppContext';
import { detectPlateau, initializeGemini } from '@/utils/gemini';

export default function PlateauBreakerScreen() {
  const { profile, apiKey, dailyLogs, savePlateauAnalysis, plateauAnalysis } = useApp();
  const [analysis, setAnalysis] = useState<any>(null);

  const analyzePlateauMutation = useMutation({
    mutationFn: async () => {
      if (!apiKey || !profile) throw new Error('API key or profile not available');
      initializeGemini(apiKey);
      const result = await detectPlateau(profile, dailyLogs);
      return result;
    },
    onSuccess: async (data) => {
      setAnalysis(data);
      await savePlateauAnalysis({
        id: Date.now().toString(),
        analyzedAt: new Date().toISOString(),
        plateauDetected: data.plateauDetected,
        plateauType: data.plateauType,
        plateauDuration: data.plateauDuration,
        possibleCauses: data.possibleCauses,
        interventions: data.interventions,
        recommendations: data.recommendations,
        preventionStrategies: data.preventionStrategies,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
    onError: () => {
      Alert.alert('Error', 'Failed to analyze plateau');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  const latestAnalysis = plateauAnalysis[0] || analysis;

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <X size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Plateau Breaker</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.infoCard}>
            <AlertTriangle size={24} color={theme.colors.warning} />
            <Text style={styles.infoText}>
              AI analyzes your progress to detect plateaus and provides solutions
            </Text>
          </View>

          {!latestAnalysis ? (
            <TouchableOpacity
              style={styles.analyzeButton}
              onPress={() => analyzePlateauMutation.mutate()}
              disabled={analyzePlateauMutation.isPending || dailyLogs.length < 14}
            >
              {analyzePlateauMutation.isPending ? (
                <ActivityIndicator color={theme.colors.text} />
              ) : (
                <>
                  <Sparkles size={20} color={theme.colors.text} />
                  <Text style={styles.analyzeButtonText}>
                    {dailyLogs.length < 14 ? 'Need 14+ days of data' : 'Analyze for Plateau'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          ) : (
            <>
              <View style={[styles.statusCard, latestAnalysis.plateauDetected ? styles.statusCardWarning : styles.statusCardSuccess]}>
                <Text style={styles.statusTitle}>
                  {latestAnalysis.plateauDetected ? '⚠️ Plateau Detected' : '✅ No Plateau'}
                </Text>
                {latestAnalysis.plateauDetected && (
                  <>
                    <Text style={styles.statusType}>Type: {latestAnalysis.plateauType}</Text>
                    <Text style={styles.statusDuration}>Duration: {latestAnalysis.plateauDuration} weeks</Text>
                  </>
                )}
              </View>

              {latestAnalysis.possibleCauses?.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>🔍 Possible Causes</Text>
                  {latestAnalysis.possibleCauses.map((cause: any, idx: number) => (
                    <View key={idx} style={styles.causeCard}>
                      <View style={styles.causeHeader}>
                        <Text style={styles.causeName}>{cause.cause}</Text>
                        <View style={[
                          styles.likelihoodBadge,
                          { backgroundColor: cause.likelihood === 'high' ? theme.colors.error : cause.likelihood === 'medium' ? theme.colors.warning : theme.colors.info }
                        ]}>
                          <Text style={styles.likelihoodText}>{cause.likelihood}</Text>
                        </View>
                      </View>
                      <Text style={styles.causeEvidence}>{cause.evidence}</Text>
                    </View>
                  ))}
                </View>
              )}

              {latestAnalysis.interventions?.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>💪 Interventions</Text>
                  {latestAnalysis.interventions.map((intervention: any, idx: number) => (
                    <View key={idx} style={styles.interventionCard}>
                      <Text style={styles.interventionName}>{intervention.name}</Text>
                      <Text style={styles.interventionDuration}>Duration: {intervention.duration}</Text>
                      <Text style={styles.interventionDescription}>{intervention.description}</Text>
                      <View style={styles.stepsContainer}>
                        <Text style={styles.stepsTitle}>Steps:</Text>
                        {intervention.steps.map((step: string, sidx: number) => (
                          <Text key={sidx} style={styles.stepText}>• {step}</Text>
                        ))}
                      </View>
                      <View style={styles.outcomeContainer}>
                        <Text style={styles.outcomeTitle}>Expected Outcome:</Text>
                        <Text style={styles.outcomeText}>{intervention.expectedOutcome}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}

              {latestAnalysis.recommendations?.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>💡 Recommendations</Text>
                  {latestAnalysis.recommendations.map((rec: string, idx: number) => (
                    <Text key={idx} style={styles.recommendationText}>• {rec}</Text>
                  ))}
                </View>
              )}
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
  analyzeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.warning,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
  },
  analyzeButtonText: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  statusCard: {
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
  },
  statusCardWarning: {
    backgroundColor: theme.colors.warning + '20',
    borderWidth: 2,
    borderColor: theme.colors.warning,
  },
  statusCardSuccess: {
    backgroundColor: theme.colors.success + '20',
    borderWidth: 2,
    borderColor: theme.colors.success,
  },
  statusTitle: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  statusType: {
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
    textTransform: 'capitalize',
  },
  statusDuration: {
    fontSize: theme.fontSize.base,
    color: theme.colors.textSecondary,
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
  causeCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  causeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  causeName: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
    flex: 1,
  },
  likelihoodBadge: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
  },
  likelihoodText: {
    fontSize: theme.fontSize.xs,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    textTransform: 'uppercase',
  },
  causeEvidence: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    lineHeight: 20,
  },
  interventionCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  interventionName: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.accent,
    marginBottom: theme.spacing.xs,
  },
  interventionDuration: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
  },
  interventionDescription: {
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
    lineHeight: 22,
    marginBottom: theme.spacing.md,
  },
  stepsContainer: {
    marginBottom: theme.spacing.md,
  },
  stepsTitle: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  stepText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
    lineHeight: 20,
    marginBottom: theme.spacing.xs,
  },
  outcomeContainer: {
    backgroundColor: theme.colors.accent + '20',
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.sm,
  },
  outcomeTitle: {
    fontSize: theme.fontSize.xs,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.accent,
    marginBottom: theme.spacing.xs,
  },
  outcomeText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
    lineHeight: 20,
  },
  recommendationText: {
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
    lineHeight: 22,
    marginBottom: theme.spacing.xs,
  },
});
