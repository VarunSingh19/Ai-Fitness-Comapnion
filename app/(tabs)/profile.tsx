import { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
} from 'react-native';
import { Stack, router } from 'expo-router';
import {
  User,
  Settings,
  Target,
  Activity,
  LogOut,
  Edit3,
  ChevronRight,
  Trophy,
  Flame,
  Droplets,
  X,
  Pill,
  Clock,
  TrendingUp,
  Dumbbell,
  ChefHat,
  AlertTriangle,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useMutation } from '@tanstack/react-query';

import { theme } from '@/constants/theme';
import { useApp } from '@/contexts/AppContext';
import type { BodyMeasurements } from '@/types';

type ModalType = 'weight' | 'measurements' | 'goals' | 'settings' | null;

export default function ProfileScreen() {
  const { profile, saveProfile, streaks, achievements } = useApp();
  const [modalVisible, setModalVisible] = useState<ModalType>(null);
  const [weightInput, setWeightInput] = useState('');
  const [measurements, setMeasurements] = useState<Partial<BodyMeasurements>>({
    neck: 0,
    shoulders: 0,
    chest: 0,
    waist: 0,
    hips: 0,
    thighs: 0,
    arms: 0,
  });

  const updateWeightMutation = useMutation({
    mutationFn: async (weight: number) => {
      await saveProfile({ weight });
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Success', 'Weight updated successfully!');
      setModalVisible(null);
      setWeightInput('');
    },
  });

  const updateMeasurementsMutation = useMutation({
    mutationFn: async (newMeasurements: Partial<BodyMeasurements>) => {
      await saveProfile({
        measurements: {
          ...newMeasurements,
          date: new Date().toISOString(),
        } as BodyMeasurements,
      });
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Success', 'Measurements updated successfully!');
      setModalVisible(null);
    },
  });

  const handleWeightSubmit = () => {
    const weight = parseFloat(weightInput);
    if (isNaN(weight) || weight <= 0) {
      Alert.alert('Invalid Input', 'Please enter a valid weight');
      return;
    }
    updateWeightMutation.mutate(weight);
  };

  const handleMeasurementsSubmit = () => {
    updateMeasurementsMutation.mutate(measurements);
  };

  const unlockedAchievements = achievements?.filter(a => a.unlockedAt) || [];
  const totalAchievements = achievements?.length || 0;

  const dailyLogStreak = streaks?.find(s => s.type === 'daily_log');
  const proteinStreak = streaks?.find(s => s.type === 'protein_goal');
  const workoutStreak = streaks?.find(s => s.type === 'workout');
  const waterStreak = streaks?.find(s => s.type === 'water_intake');

  if (!profile) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading profile...</Text>
      </View>
    );
  }

  const progressPercent = profile.targetWeight > profile.weight
    ? 0
    : ((profile.weight - profile.targetWeight) / profile.weight) * 100;

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Profile' }} />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.avatarContainer}>
            <User size={48} color={theme.colors.primary} />
          </View>
          <Text style={styles.name}>{profile.name || 'Fitness Champion'}</Text>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{profile.age}</Text>
              <Text style={styles.statLabel}>Years</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{profile.height}cm</Text>
              <Text style={styles.statLabel}>Height</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{profile.weight}kg</Text>
              <Text style={styles.statLabel}>Weight</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🔥 Streaks</Text>
          <View style={styles.streaksGrid}>
            <View style={styles.streakCard}>
              <Flame size={24} color={theme.colors.warning} />
              <Text style={styles.streakValue}>{dailyLogStreak?.currentStreak || 0}</Text>
              <Text style={styles.streakLabel}>Daily Logs</Text>
            </View>
            <View style={styles.streakCard}>
              <Activity size={24} color={theme.colors.protein} />
              <Text style={styles.streakValue}>{proteinStreak?.currentStreak || 0}</Text>
              <Text style={styles.streakLabel}>Protein Goal</Text>
            </View>
            <View style={styles.streakCard}>
              <Trophy size={24} color={theme.colors.accent} />
              <Text style={styles.streakValue}>{workoutStreak?.currentStreak || 0}</Text>
              <Text style={styles.streakLabel}>Workouts</Text>
            </View>
            <View style={styles.streakCard}>
              <Droplets size={24} color={theme.colors.info} />
              <Text style={styles.streakValue}>{waterStreak?.currentStreak || 0}</Text>
              <Text style={styles.streakLabel}>Hydration</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🏆 Achievements</Text>
          <View style={styles.achievementsSummary}>
            <Text style={styles.achievementsText}>
              {unlockedAchievements.length} of {totalAchievements} unlocked
            </Text>
            <View style={styles.achievementsBar}>
              <View
                style={[
                  styles.achievementsProgress,
                  { width: `${(unlockedAchievements.length / totalAchievements) * 100}%` },
                ]}
              />
            </View>
          </View>
          <View style={styles.achievementsGrid}>
            {achievements?.slice(0, 6).map((achievement) => (
              <View
                key={achievement.id}
                style={[
                  styles.achievementBadge,
                  !achievement.unlockedAt && styles.achievementLocked,
                ]}
              >
                <Text style={styles.achievementIcon}>{achievement.icon}</Text>
                <Text style={styles.achievementName}>{achievement.name}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>📊 Progress</Text>
            <TouchableOpacity onPress={() => setModalVisible('weight')}>
              <Edit3 size={20} color={theme.colors.primary} />
            </TouchableOpacity>
          </View>
          <View style={styles.progressCard}>
            <View style={styles.progressRow}>
              <View>
                <Text style={styles.progressLabel}>Current Weight</Text>
                <Text style={styles.progressValue}>{profile.weight} kg</Text>
              </View>
              <ChevronRight size={24} color={theme.colors.textSecondary} />
              <View>
                <Text style={styles.progressLabel}>Target Weight</Text>
                <Text style={styles.progressValue}>{profile.targetWeight} kg</Text>
              </View>
            </View>
            <View style={styles.progressBarContainer}>
              <View
                style={[
                  styles.progressBar,
                  { width: `${Math.min(progressPercent, 100)}%` },
                ]}
              />
            </View>
            <Text style={styles.progressText}>
              {Math.abs(profile.weight - profile.targetWeight).toFixed(1)} kg to go
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>📏 Measurements</Text>
            <TouchableOpacity onPress={() => setModalVisible('measurements')}>
              <Edit3 size={20} color={theme.colors.primary} />
            </TouchableOpacity>
          </View>
          {profile.measurements ? (
            <View style={styles.measurementsGrid}>
              <View style={styles.measurementItem}>
                <Text style={styles.measurementLabel}>Waist</Text>
                <Text style={styles.measurementValue}>{profile.measurements.waist}cm</Text>
              </View>
              <View style={styles.measurementItem}>
                <Text style={styles.measurementLabel}>Chest</Text>
                <Text style={styles.measurementValue}>{profile.measurements.chest}cm</Text>
              </View>
              <View style={styles.measurementItem}>
                <Text style={styles.measurementLabel}>Arms</Text>
                <Text style={styles.measurementValue}>{profile.measurements.arms}cm</Text>
              </View>
              <View style={styles.measurementItem}>
                <Text style={styles.measurementLabel}>Thighs</Text>
                <Text style={styles.measurementValue}>{profile.measurements.thighs}cm</Text>
              </View>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => setModalVisible('measurements')}
            >
              <Text style={styles.addButtonText}>Add Measurements</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🎯 Goals</Text>
          <View style={styles.goalsContainer}>
            {profile.goals.map((goal, idx) => (
              <View key={idx} style={styles.goalChip}>
                <Target size={16} color={theme.colors.primary} />
                <Text style={styles.goalText}>{goal.replace('_', ' ')}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💪 Advanced Features</Text>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => router.push('/supplements')}
          >
            <Pill size={20} color={theme.colors.primary} />
            <Text style={styles.actionButtonText}>Supplement Stack</Text>
            <ChevronRight size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => router.push('/meal-timing')}
          >
            <Clock size={20} color={theme.colors.accent} />
            <Text style={styles.actionButtonText}>Meal Timing Optimizer</Text>
            <ChevronRight size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => router.push('/body-recomp')}
          >
            <TrendingUp size={20} color={theme.colors.secondary} />
            <Text style={styles.actionButtonText}>Body Recomposition Predictor</Text>
            <ChevronRight size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => router.push('/workout-builder')}
          >
            <Dumbbell size={20} color={theme.colors.accent} />
            <Text style={styles.actionButtonText}>Workout Routine Builder</Text>
            <ChevronRight size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => router.push('/meal-prep')}
          >
            <ChefHat size={20} color={theme.colors.primary} />
            <Text style={styles.actionButtonText}>Meal Prep Planner</Text>
            <ChevronRight size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => router.push('/plateau-breaker')}
          >
            <AlertTriangle size={20} color={theme.colors.warning} />
            <Text style={styles.actionButtonText}>Plateau Breaker</Text>
            <ChevronRight size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⚙️ Settings</Text>
          <TouchableOpacity style={styles.actionButton} onPress={() => setModalVisible('settings')}>
            <Settings size={20} color={theme.colors.text} />
            <Text style={styles.actionButtonText}>App Settings</Text>
            <ChevronRight size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.logoutButton]}
            onPress={() => {
              Alert.alert(
                'Logout',
                'Are you sure you want to logout? Your data is stored locally.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Logout', style: 'destructive' },
                ]
              );
            }}
          >
            <LogOut size={20} color={theme.colors.error} />
            <Text style={[styles.actionButtonText, { color: theme.colors.error }]}>Logout</Text>
            <ChevronRight size={20} color={theme.colors.error} />
          </TouchableOpacity>
        </View>

        <View style={styles.bottomPadding} />
      </ScrollView>

      <Modal
        visible={modalVisible === 'weight'}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Update Weight</Text>
              <TouchableOpacity onPress={() => setModalVisible(null)}>
                <X size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.input}
              placeholder="Enter weight (kg)"
              placeholderTextColor={theme.colors.textTertiary}
              keyboardType="decimal-pad"
              value={weightInput}
              onChangeText={setWeightInput}
            />

            <TouchableOpacity
              style={[
                styles.submitButton,
                !weightInput && styles.submitButtonDisabled,
              ]}
              onPress={handleWeightSubmit}
              disabled={!weightInput || updateWeightMutation.isPending}
            >
              <Text style={styles.submitButtonText}>
                {updateWeightMutation.isPending ? 'Saving...' : 'Save Weight'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        visible={modalVisible === 'measurements'}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(null)}
      >
        <View style={styles.modalOverlay}>
          <ScrollView style={styles.modalScrollContent}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Body Measurements</Text>
                <TouchableOpacity onPress={() => setModalVisible(null)}>
                  <X size={24} color={theme.colors.text} />
                </TouchableOpacity>
              </View>

              <View style={styles.measurementInputs}>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Neck (cm)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="0"
                    placeholderTextColor={theme.colors.textTertiary}
                    keyboardType="decimal-pad"
                    value={measurements.neck?.toString()}
                    onChangeText={(text) =>
                      setMeasurements({ ...measurements, neck: parseFloat(text) || 0 })
                    }
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Shoulders (cm)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="0"
                    placeholderTextColor={theme.colors.textTertiary}
                    keyboardType="decimal-pad"
                    value={measurements.shoulders?.toString()}
                    onChangeText={(text) =>
                      setMeasurements({ ...measurements, shoulders: parseFloat(text) || 0 })
                    }
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Chest (cm)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="0"
                    placeholderTextColor={theme.colors.textTertiary}
                    keyboardType="decimal-pad"
                    value={measurements.chest?.toString()}
                    onChangeText={(text) =>
                      setMeasurements({ ...measurements, chest: parseFloat(text) || 0 })
                    }
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Waist (cm)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="0"
                    placeholderTextColor={theme.colors.textTertiary}
                    keyboardType="decimal-pad"
                    value={measurements.waist?.toString()}
                    onChangeText={(text) =>
                      setMeasurements({ ...measurements, waist: parseFloat(text) || 0 })
                    }
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Hips (cm)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="0"
                    placeholderTextColor={theme.colors.textTertiary}
                    keyboardType="decimal-pad"
                    value={measurements.hips?.toString()}
                    onChangeText={(text) =>
                      setMeasurements({ ...measurements, hips: parseFloat(text) || 0 })
                    }
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Thighs (cm)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="0"
                    placeholderTextColor={theme.colors.textTertiary}
                    keyboardType="decimal-pad"
                    value={measurements.thighs?.toString()}
                    onChangeText={(text) =>
                      setMeasurements({ ...measurements, thighs: parseFloat(text) || 0 })
                    }
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Arms (cm)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="0"
                    placeholderTextColor={theme.colors.textTertiary}
                    keyboardType="decimal-pad"
                    value={measurements.arms?.toString()}
                    onChangeText={(text) =>
                      setMeasurements({ ...measurements, arms: parseFloat(text) || 0 })
                    }
                  />
                </View>
              </View>

              <TouchableOpacity
                style={styles.submitButton}
                onPress={handleMeasurementsSubmit}
                disabled={updateMeasurementsMutation.isPending}
              >
                <Text style={styles.submitButtonText}>
                  {updateMeasurementsMutation.isPending ? 'Saving...' : 'Save Measurements'}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>

      <Modal
        visible={modalVisible === 'settings'}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Settings</Text>
              <TouchableOpacity onPress={() => setModalVisible(null)}>
                <X size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.settingsContainer}>
              <View style={styles.settingItem}>
                <Text style={styles.settingLabel}>Units</Text>
                <Text style={styles.settingValue}>{profile.units === 'metric' ? 'Metric' : 'Imperial'}</Text>
              </View>

              <View style={styles.settingItem}>
                <Text style={styles.settingLabel}>Activity Level</Text>
                <Text style={styles.settingValue}>{profile.activityLevel.replace('_', ' ')}</Text>
              </View>

              <View style={styles.settingDivider} />

              <Text style={styles.settingsSectionTitle}>Daily Targets</Text>
              <View style={styles.settingItem}>
                <Text style={styles.settingLabel}>Calories</Text>
                <Text style={styles.settingValue}>{profile.dailyCalories} kcal</Text>
              </View>
              <View style={styles.settingItem}>
                <Text style={styles.settingLabel}>Protein</Text>
                <Text style={styles.settingValue}>{profile.dailyProtein} g</Text>
              </View>
              <View style={styles.settingItem}>
                <Text style={styles.settingLabel}>Carbs</Text>
                <Text style={styles.settingValue}>{profile.dailyCarbs} g</Text>
              </View>
              <View style={styles.settingItem}>
                <Text style={styles.settingLabel}>Fats</Text>
                <Text style={styles.settingValue}>{profile.dailyFats} g</Text>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: theme.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: theme.fontSize.base,
    color: theme.colors.textSecondary,
  },
  content: {
    flex: 1,
  },
  header: {
    padding: theme.spacing.lg,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  avatarContainer: {
    width: 96,
    height: 96,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
    ...theme.shadows.md,
  },
  name: {
    fontSize: theme.fontSize.xxl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.lg,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.lg,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.primary,
    marginBottom: theme.spacing.xs,
  },
  statLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: theme.colors.border,
  },
  section: {
    padding: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  sectionTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  streaksGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  streakCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  streakValue: {
    fontSize: theme.fontSize.xxl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  streakLabel: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  achievementsSummary: {
    marginBottom: theme.spacing.md,
  },
  achievementsText: {
    fontSize: theme.fontSize.base,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
  },
  achievementsBar: {
    height: 8,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.full,
    overflow: 'hidden',
  },
  achievementsProgress: {
    height: '100%',
    backgroundColor: theme.colors.accent,
  },
  achievementsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  achievementBadge: {
    width: '30%',
    aspectRatio: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    padding: theme.spacing.sm,
  },
  achievementLocked: {
    opacity: 0.4,
  },
  achievementIcon: {
    fontSize: 32,
  },
  achievementName: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.text,
    textAlign: 'center',
  },
  progressCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  progressLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  progressValue: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  progressBarContainer: {
    height: 12,
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.full,
    overflow: 'hidden',
    marginBottom: theme.spacing.sm,
  },
  progressBar: {
    height: '100%',
    backgroundColor: theme.colors.accent,
  },
  progressText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  measurementsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  measurementItem: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
  },
  measurementLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  measurementValue: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  addButton: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: theme.colors.primary,
    borderStyle: 'dashed',
  },
  addButtonText: {
    fontSize: theme.fontSize.base,
    color: theme.colors.primary,
    fontWeight: theme.fontWeight.semibold,
  },
  goalsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  goalChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.full,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  goalText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
    textTransform: 'capitalize',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  actionButtonText: {
    flex: 1,
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
    fontWeight: theme.fontWeight.medium,
  },
  logoutButton: {
    borderWidth: 1,
    borderColor: theme.colors.error,
  },
  bottomPadding: {
    height: theme.spacing.xxl,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  modalScrollContent: {
    flex: 1,
    width: '100%',
  },
  modalContent: {
    width: '100%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.xl,
    padding: theme.spacing.lg,
    maxHeight: '80%',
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
  input: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  submitButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
  },
  measurementInputs: {
    gap: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  inputGroup: {
    gap: theme.spacing.xs,
  },
  inputLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    fontWeight: theme.fontWeight.medium,
  },
  settingsContainer: {
    gap: theme.spacing.md,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
  },
  settingLabel: {
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
  },
  settingValue: {
    fontSize: theme.fontSize.base,
    color: theme.colors.textSecondary,
    textTransform: 'capitalize',
  },
  settingDivider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: theme.spacing.sm,
  },
  settingsSectionTitle: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
    marginTop: theme.spacing.sm,
  },
});
