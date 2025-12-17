import React, { useState, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  TrendingDown,
  Droplet,
  Moon,
  Award,
  Brain,
  X,
  Plus,
} from 'lucide-react-native';
import { LineChart } from 'react-native-chart-kit';
import { format, subDays, startOfWeek, endOfWeek } from 'date-fns';
import * as Haptics from 'expo-haptics';

import { useApp } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { generateWeeklyInsights } from '@/utils/gemini';
import type { HydrationLog } from '@/types';

const { width } = Dimensions.get('window');
const CHART_WIDTH = width - theme.spacing.md * 2;

export default function ProgressScreen() {
  const {
    profile,
    dailyLogs,
    todayProgress,
    todayHydration,
    insights,
    achievements,
    saveDailyLog,
    addHydration,
    saveInsight,
  } = useApp();

  const [showWeightModal, setShowWeightModal] = useState<boolean>(false);
  const [showSleepModal, setShowSleepModal] = useState<boolean>(false);
  const [showHydrationModal, setShowHydrationModal] = useState<boolean>(false);
  const [weightInput, setWeightInput] = useState<string>('');
  const [sleepInput, setSleepInput] = useState<string>('');
  const [energyInput, setEnergyInput] = useState<number>(5);
  const [hydrationAmount, setHydrationAmount] = useState<string>('250');
  const [generatingInsights, setGeneratingInsights] = useState<boolean>(false);

  const last7Days = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      days.push(format(subDays(new Date(), i), 'yyyy-MM-dd'));
    }
    return days;
  }, []);

  const weightData = useMemo(() => {
    const weights = last7Days.map(date => {
      const log = dailyLogs.find(l => l.date === date);
      return log?.weight || 0;
    });
    return weights;
  }, [dailyLogs, last7Days]);



  const hydrationGoal = useMemo(() => {
    if (!profile) return 2000;
    return Math.round(profile.weight * 35);
  }, [profile]);

  const weeklyAverage = useMemo(() => {
    const validWeights = weightData.filter(w => w > 0);
    if (validWeights.length === 0) return 0;
    return validWeights.reduce((sum, w) => sum + w, 0) / validWeights.length;
  }, [weightData]);

  const weightTrend = useMemo(() => {
    const validWeights = weightData.filter(w => w > 0);
    if (validWeights.length < 2) return 0;
    return validWeights[validWeights.length - 1] - validWeights[0];
  }, [weightData]);

  const latestInsight = insights.length > 0 ? insights[0] : null;

  const unlockedAchievements = achievements.filter(a => a.unlockedAt);
  const progressAchievements = achievements.filter(
    a => !a.unlockedAt && a.progress > 0
  );

  const handleSaveWeight = async () => {
    if (!weightInput || isNaN(parseFloat(weightInput))) return;

    try {
      const today = format(new Date(), 'yyyy-MM-dd');
      const existingLog = dailyLogs.find(l => l.date === today);

      await saveDailyLog({
        ...todayProgress,
        weight: parseFloat(weightInput),
        energyLevel: existingLog?.energyLevel,
        sleepQuality: existingLog?.sleepQuality,
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowWeightModal(false);
      setWeightInput('');
    } catch (error) {
      console.error('Error saving weight:', error);
    }
  };

  const handleSaveSleep = async () => {
    if (!sleepInput || isNaN(parseFloat(sleepInput))) return;

    try {
      const today = format(new Date(), 'yyyy-MM-dd');
      const existingLog = dailyLogs.find(l => l.date === today);

      await saveDailyLog({
        ...todayProgress,
        sleepQuality: parseFloat(sleepInput),
        energyLevel: energyInput,
        weight: existingLog?.weight,
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowSleepModal(false);
      setSleepInput('');
      setEnergyInput(5);
    } catch (error) {
      console.error('Error saving sleep:', error);
    }
  };

  const handleAddHydration = async () => {
    if (!hydrationAmount || isNaN(parseFloat(hydrationAmount))) return;

    try {
      const log: HydrationLog = {
        id: Date.now().toString(),
        timestamp: new Date().toISOString(),
        amount: parseFloat(hydrationAmount),
        type: 'water',
      };

      await addHydration(log);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowHydrationModal(false);
    } catch (error) {
      console.error('Error adding hydration:', error);
    }
  };

  const handleGenerateInsights = async () => {
    if (!profile || dailyLogs.length < 3) return;

    setGeneratingInsights(true);
    try {
      const weekStart = startOfWeek(new Date());
      const weekEnd = endOfWeek(new Date());

      const weekLogs = dailyLogs.filter(log => {
        const date = new Date(log.date);
        return date >= weekStart && date <= weekEnd;
      });

      const aiInsights = await generateWeeklyInsights(profile, weekLogs);

      await saveInsight({
        id: Date.now().toString(),
        weekStart: format(weekStart, 'yyyy-MM-dd'),
        weekEnd: format(weekEnd, 'yyyy-MM-dd'),
        insights: aiInsights.insights,
        patterns: aiInsights.patterns,
        recommendations: aiInsights.recommendations,
        generatedAt: new Date().toISOString(),
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error('Error generating insights:', error);
    } finally {
      setGeneratingInsights(false);
    }
  };

  if (!profile) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>Complete onboarding to see progress</Text>
      </View>
    );
  }

  const hasWeightData = weightData.some(w => w > 0);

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
          <Text style={styles.title}>Progress</Text>

          <View style={styles.quickStats}>
            <StatCard
              icon={TrendingDown}
              label="Weight Trend"
              value={weightTrend !== 0 ? `${weightTrend > 0 ? '+' : ''}${weightTrend.toFixed(1)}kg` : 'No data'}
              color={weightTrend < 0 ? theme.colors.success : theme.colors.error}
              onPress={() => setShowWeightModal(true)}
            />
            <StatCard
              icon={Droplet}
              label="Hydration"
              value={`${todayHydration}ml`}
              subtitle={`/ ${hydrationGoal}ml`}
              color={theme.colors.info}
              onPress={() => setShowHydrationModal(true)}
            />
          </View>

          {hasWeightData && (
            <View style={styles.chartCard}>
              <View style={styles.chartHeader}>
                <Text style={styles.chartTitle}>Weight Progress (7 days)</Text>
                <Text style={styles.chartSubtitle}>
                  Avg: {weeklyAverage > 0 ? `${weeklyAverage.toFixed(1)}kg` : 'N/A'}
                </Text>
              </View>
              <LineChart
                data={{
                  labels: last7Days.map(d => format(new Date(d), 'EEE')),
                  datasets: [{ data: weightData.length > 0 ? weightData : [0] }],
                }}
                width={CHART_WIDTH}
                height={200}
                chartConfig={{
                  backgroundColor: theme.colors.surface,
                  backgroundGradientFrom: theme.colors.surface,
                  backgroundGradientTo: theme.colors.surfaceLight,
                  decimalPlaces: 1,
                  color: (opacity = 1) => `rgba(79, 70, 229, ${opacity})`,
                  labelColor: (opacity = 1) => `rgba(156, 163, 175, ${opacity})`,
                  style: { borderRadius: theme.borderRadius.md },
                  propsForDots: {
                    r: '4',
                    strokeWidth: '2',
                    stroke: theme.colors.primary,
                  },
                }}
                bezier
                style={styles.chart}
              />
            </View>
          )}

          <View style={styles.quickActions}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => setShowWeightModal(true)}
            >
              <TrendingDown size={20} color={theme.colors.primary} />
              <Text style={styles.actionButtonText}>Log Weight</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => setShowSleepModal(true)}
            >
              <Moon size={20} color={theme.colors.secondary} />
              <Text style={styles.actionButtonText}>Log Sleep</Text>
            </TouchableOpacity>
          </View>

          {latestInsight && (
            <View style={styles.insightsCard}>
              <View style={styles.insightsHeader}>
                <View style={styles.insightsHeaderLeft}>
                  <Brain size={24} color={theme.colors.accent} />
                  <Text style={styles.insightsTitle}>AI Insights</Text>
                </View>
                <Text style={styles.insightsDate}>
                  {format(new Date(latestInsight.generatedAt), 'MMM d')}
                </Text>
              </View>

              <View style={styles.insightsList}>
                {latestInsight.insights.slice(0, 3).map((insight, index) => (
                  <View key={index} style={styles.insightItem}>
                    <View style={styles.insightDot} />
                    <Text style={styles.insightText}>{insight}</Text>
                  </View>
                ))}
              </View>

              {latestInsight.patterns.length > 0 && (
                <View style={styles.patternsSection}>
                  <Text style={styles.patternsSectionTitle}>Patterns Detected</Text>
                  {latestInsight.patterns.slice(0, 2).map((pattern, index) => (
                    <View key={index} style={styles.patternItem}>
                      <View
                        style={[
                          styles.patternIndicator,
                          {
                            backgroundColor:
                              pattern.impact === 'positive'
                                ? theme.colors.success
                                : pattern.impact === 'negative'
                                ? theme.colors.error
                                : theme.colors.textTertiary,
                          },
                        ]}
                      />
                      <Text style={styles.patternText}>{pattern.description}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}

          <TouchableOpacity
            style={[styles.generateButton, generatingInsights && styles.generateButtonDisabled]}
            onPress={handleGenerateInsights}
            disabled={generatingInsights || dailyLogs.length < 3}
          >
            {generatingInsights ? (
              <ActivityIndicator size="small" color={theme.colors.text} />
            ) : (
              <>
                <Brain size={20} color={theme.colors.text} />
                <Text style={styles.generateButtonText}>
                  {dailyLogs.length < 3
                    ? 'Need 3+ days of data'
                    : 'Generate Weekly Insights'}
                </Text>
              </>
            )}
          </TouchableOpacity>

          {unlockedAchievements.length > 0 && (
            <View style={styles.achievementsCard}>
              <View style={styles.achievementsHeader}>
                <Award size={24} color={theme.colors.warning} />
                <Text style={styles.achievementsTitle}>Achievements</Text>
              </View>

              <View style={styles.achievementsList}>
                {unlockedAchievements.slice(0, 3).map(achievement => (
                  <View key={achievement.id} style={styles.achievementItem}>
                    <Text style={styles.achievementIcon}>{achievement.icon}</Text>
                    <View style={styles.achievementInfo}>
                      <Text style={styles.achievementName}>{achievement.name}</Text>
                      <Text style={styles.achievementDescription}>
                        {achievement.description}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}

          {progressAchievements.length > 0 && (
            <View style={styles.inProgressCard}>
              <Text style={styles.inProgressTitle}>In Progress</Text>
              {progressAchievements.slice(0, 3).map(achievement => (
                <View key={achievement.id} style={styles.inProgressItem}>
                  <Text style={styles.inProgressIcon}>{achievement.icon}</Text>
                  <View style={styles.inProgressInfo}>
                    <Text style={styles.inProgressName}>{achievement.name}</Text>
                    <View style={styles.progressBar}>
                      <View
                        style={[
                          styles.progressFill,
                          {
                            width: `${(achievement.progress / achievement.requirement) * 100}%`,
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.inProgressText}>
                      {achievement.progress} / {achievement.requirement}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>

      <Modal visible={showWeightModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Log Weight</Text>
              <TouchableOpacity onPress={() => setShowWeightModal(false)}>
                <X size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.input}
              placeholder={`Weight (${profile.units === 'metric' ? 'kg' : 'lbs'})`}
              placeholderTextColor={theme.colors.textTertiary}
              keyboardType="decimal-pad"
              value={weightInput}
              onChangeText={setWeightInput}
              autoFocus
            />

            <TouchableOpacity style={styles.saveButton} onPress={handleSaveWeight}>
              <Text style={styles.saveButtonText}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={showSleepModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Log Sleep & Energy</Text>
              <TouchableOpacity onPress={() => setShowSleepModal(false)}>
                <X size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Sleep Hours</Text>
            <TextInput
              style={styles.input}
              placeholder="Hours (e.g., 7.5)"
              placeholderTextColor={theme.colors.textTertiary}
              keyboardType="decimal-pad"
              value={sleepInput}
              onChangeText={setSleepInput}
            />

            <Text style={styles.inputLabel}>Energy Level: {energyInput}/10</Text>
            <View style={styles.sliderContainer}>
              {[...Array(10)].map((_, i) => (
                <TouchableOpacity
                  key={i}
                  style={[
                    styles.sliderButton,
                    energyInput >= i + 1 && styles.sliderButtonActive,
                  ]}
                  onPress={() => setEnergyInput(i + 1)}
                >
                  <Text
                    style={[
                      styles.sliderButtonText,
                      energyInput >= i + 1 && styles.sliderButtonTextActive,
                    ]}
                  >
                    {i + 1}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.saveButton} onPress={handleSaveSleep}>
              <Text style={styles.saveButtonText}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={showHydrationModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Water</Text>
              <TouchableOpacity onPress={() => setShowHydrationModal(false)}>
                <X size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.quickAmounts}>
              {[250, 500, 750, 1000].map(amount => (
                <TouchableOpacity
                  key={amount}
                  style={styles.quickAmountButton}
                  onPress={() => setHydrationAmount(amount.toString())}
                >
                  <Text style={styles.quickAmountText}>{amount}ml</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={styles.input}
              placeholder="Custom amount (ml)"
              placeholderTextColor={theme.colors.textTertiary}
              keyboardType="number-pad"
              value={hydrationAmount}
              onChangeText={setHydrationAmount}
            />

            <TouchableOpacity style={styles.saveButton} onPress={handleAddHydration}>
              <Plus size={20} color={theme.colors.text} />
              <Text style={styles.saveButtonText}>Add</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

interface StatCardProps {
  icon: React.ComponentType<any>;
  label: string;
  value: string;
  subtitle?: string;
  color: string;
  onPress: () => void;
}

const StatCard: React.FC<StatCardProps> = ({
  icon: Icon,
  label,
  value,
  subtitle,
  color,
  onPress,
}) => (
  <TouchableOpacity style={styles.statCard} onPress={onPress}>
    <View style={[styles.statIconContainer, { backgroundColor: color + '20' }]}>
      <Icon size={20} color={color} />
    </View>
    <Text style={styles.statLabel}>{label}</Text>
    <Text style={styles.statValue}>{value}</Text>
    {subtitle && <Text style={styles.statSubtitle}>{subtitle}</Text>}
  </TouchableOpacity>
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
  emptyText: {
    fontSize: theme.fontSize.base,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: theme.spacing.xxl,
  },

  title: {
    fontSize: theme.fontSize.xxxl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.lg,
  },

  quickStats: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  statCard: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    ...theme.shadows.sm,
  },
  statIconContainer: {
    width: 40,
    height: 40,
    borderRadius: theme.borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.sm,
  },
  statLabel: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textSecondary,
    fontWeight: theme.fontWeight.medium,
    marginBottom: 4,
  },
  statValue: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  statSubtitle: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textTertiary,
    marginTop: 2,
  },

  chartCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
    ...theme.shadows.sm,
  },
  chartHeader: {
    marginBottom: theme.spacing.md,
  },
  chartTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: 4,
  },
  chartSubtitle: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  chart: {
    borderRadius: theme.borderRadius.md,
  },

  quickActions: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  actionButtonText: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
  },

  insightsCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    ...theme.shadows.md,
  },
  insightsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  insightsHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  insightsTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  insightsDate: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  insightsList: {
    gap: theme.spacing.sm,
  },
  insightItem: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  insightDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.accent,
    marginTop: 8,
  },
  insightText: {
    flex: 1,
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
    lineHeight: 22,
  },
  patternsSection: {
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  patternsSectionTitle: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
  },
  patternItem: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  patternIndicator: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 8,
  },
  patternText: {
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
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
    ...theme.shadows.md,
  },
  generateButtonDisabled: {
    opacity: 0.5,
  },
  generateButtonText: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },

  achievementsCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    ...theme.shadows.sm,
  },
  achievementsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  achievementsTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  achievementsList: {
    gap: theme.spacing.md,
  },
  achievementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  achievementIcon: {
    fontSize: 32,
  },
  achievementInfo: {
    flex: 1,
  },
  achievementName: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
    marginBottom: 2,
  },
  achievementDescription: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },

  inProgressCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  inProgressTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  inProgressItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  inProgressIcon: {
    fontSize: 28,
    opacity: 0.5,
  },
  inProgressInfo: {
    flex: 1,
  },
  inProgressName: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.medium,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  progressBar: {
    height: 6,
    backgroundColor: theme.colors.surfaceLight,
    borderRadius: theme.borderRadius.full,
    overflow: 'hidden',
    marginBottom: theme.spacing.xs,
  },
  progressFill: {
    height: '100%',
    backgroundColor: theme.colors.accent,
    borderRadius: theme.borderRadius.full,
  },
  inProgressText: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textTertiary,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.borderRadius.xl,
    borderTopRightRadius: theme.borderRadius.xl,
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  modalTitle: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  inputLabel: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.medium,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  input: {
    backgroundColor: theme.colors.surfaceLight,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  sliderContainer: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.lg,
  },
  sliderButton: {
    flex: 1,
    aspectRatio: 1,
    backgroundColor: theme.colors.surfaceLight,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sliderButtonActive: {
    backgroundColor: theme.colors.primary,
  },
  sliderButtonText: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textTertiary,
  },
  sliderButtonTextActive: {
    color: theme.colors.text,
  },
  quickAmounts: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  quickAmountButton: {
    flex: 1,
    backgroundColor: theme.colors.info + '20',
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.sm,
    alignItems: 'center',
  },
  quickAmountText: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.info,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
  },
  saveButtonText: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
});
