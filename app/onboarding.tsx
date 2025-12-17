import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Target, Scale, Activity, Check } from 'lucide-react-native';

import { useApp } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { initializeGemini } from '@/utils/gemini';

type Step = 'welcome' | 'profile' | 'goals' | 'apiKey' | 'complete';

export default function OnboardingScreen() {
  const { saveProfile, saveApiKey } = useApp();
  
  const [step, setStep] = useState<Step>('welcome');
  const [loading, setLoading] = useState<boolean>(false);
  const [fadeAnim] = useState(new Animated.Value(1));
  
  const [name, setName] = useState<string>('');
  const [age, setAge] = useState<string>('25');
  const [height, setHeight] = useState<string>('170');
  const [weight, setWeight] = useState<string>('70');
  const [targetWeight, setTargetWeight] = useState<string>('65');
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('other');
  const [activityLevel, setActivityLevel] = useState<'sedentary' | 'light' | 'moderate' | 'very_active' | 'extreme'>('moderate');
  const [goals, setGoals] = useState<('weight_loss' | 'muscle_gain' | 'maintenance' | 'athletic_performance')[]>([]);
  const [apiKey, setApiKey] = useState<string>('');

  const fadeTransition = (callback: () => void) => {
    Animated.sequence([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();
    
    setTimeout(callback, 150);
  };

  const handleNext = () => {
    if (step === 'welcome') {
      fadeTransition(() => setStep('profile'));
    } else if (step === 'profile') {
      fadeTransition(() => setStep('goals'));
    } else if (step === 'goals') {
      fadeTransition(() => setStep('apiKey'));
    } else if (step === 'apiKey') {
      handleComplete();
    }
  };

  const handleComplete = async () => {
    if (!apiKey.trim()) {
      return;
    }

    setLoading(true);
    try {
      initializeGemini(apiKey);
      await saveApiKey(apiKey);
      
      await saveProfile({
        name: name.trim() || 'Champion',
        age: parseInt(age) || 25,
        height: parseFloat(height) || 170,
        weight: parseFloat(weight) || 70,
        targetWeight: parseFloat(targetWeight) || 65,
        gender,
        activityLevel,
        goals,
        onboardingComplete: true,
      });

      setStep('complete');
      setTimeout(() => {
        router.replace('/(tabs)');
      }, 2000);
    } catch (error) {
      console.error('Onboarding error:', error);
      setLoading(false);
    }
  };

  const toggleGoal = (goal: typeof goals[0]) => {
    setGoals(prev =>
      prev.includes(goal) ? prev.filter(g => g !== goal) : [...prev, goal]
    );
  };

  const canProceed = () => {
    if (step === 'profile') return name.trim().length > 0;
    if (step === 'goals') return goals.length > 0;
    if (step === 'apiKey') return apiKey.trim().length > 0;
    return true;
  };

  if (step === 'complete') {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={[theme.colors.primary, theme.colors.secondary]}
          style={styles.gradient}
        />
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.completeContainer}>
            <View style={styles.checkCircle}>
              <Check size={64} color={theme.colors.text} strokeWidth={3} />
            </View>
            <Text style={styles.completeTitle}>All Set!</Text>
            <Text style={styles.completeSubtitle}>
              Your AI fitness companion is ready
            </Text>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[theme.colors.background, theme.colors.surface]}
        style={styles.gradient}
      />
      
      <SafeAreaView style={styles.safeArea}>
        <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
          {step === 'welcome' && (
            <View style={styles.stepContainer}>
              <View style={styles.iconContainer}>
                <LinearGradient
                  colors={[theme.colors.primary, theme.colors.secondary]}
                  style={styles.iconGradient}
                >
                  <Target size={64} color={theme.colors.text} />
                </LinearGradient>
              </View>
              
              <Text style={styles.title}>Welcome to FitAI</Text>
              <Text style={styles.subtitle}>
                Your intelligent fitness companion powered by AI
              </Text>

              <View style={styles.featuresContainer}>
                <FeatureItem 
                  icon="🍳"
                  title="Meal Analysis"
                  description="Scan food & get instant nutrition breakdown"
                />
                <FeatureItem 
                  icon="💪"
                  title="Form Check"
                  description="AI-powered exercise form analysis"
                />
                <FeatureItem 
                  icon="🎯"
                  title="Smart Insights"
                  description="Personalized coaching & progress tracking"
                />
              </View>
            </View>
          )}

          {step === 'profile' && (
            <ScrollView style={styles.stepContainer} showsVerticalScrollIndicator={false}>
              <Text style={styles.stepTitle}>Let&apos;s get to know you</Text>
              <Text style={styles.stepSubtitle}>
                Tell us about yourself to personalize your experience
              </Text>

              <View style={styles.formContainer}>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Name</Text>
                  <TextInput
                    style={styles.input}
                    value={name}
                    onChangeText={setName}
                    placeholder="Enter your name"
                    placeholderTextColor={theme.colors.textTertiary}
                  />
                </View>

                <View style={styles.row}>
                  <View style={[styles.inputGroup, styles.halfWidth]}>
                    <Text style={styles.label}>Age</Text>
                    <TextInput
                      style={styles.input}
                      value={age}
                      onChangeText={setAge}
                      keyboardType="number-pad"
                      placeholder="25"
                      placeholderTextColor={theme.colors.textTertiary}
                    />
                  </View>

                  <View style={[styles.inputGroup, styles.halfWidth]}>
                    <Text style={styles.label}>Gender</Text>
                    <View style={styles.buttonRow}>
                      <TouchableOpacity
                        style={[styles.optionButton, gender === 'male' && styles.optionButtonActive]}
                        onPress={() => setGender('male')}
                      >
                        <Text style={[styles.optionButtonText, gender === 'male' && styles.optionButtonTextActive]}>
                          Male
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.optionButton, gender === 'female' && styles.optionButtonActive]}
                        onPress={() => setGender('female')}
                      >
                        <Text style={[styles.optionButtonText, gender === 'female' && styles.optionButtonTextActive]}>
                          Female
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>

                <View style={styles.row}>
                  <View style={[styles.inputGroup, styles.halfWidth]}>
                    <Text style={styles.label}>Height (cm)</Text>
                    <TextInput
                      style={styles.input}
                      value={height}
                      onChangeText={setHeight}
                      keyboardType="decimal-pad"
                      placeholder="170"
                      placeholderTextColor={theme.colors.textTertiary}
                    />
                  </View>

                  <View style={[styles.inputGroup, styles.halfWidth]}>
                    <Text style={styles.label}>Weight (kg)</Text>
                    <TextInput
                      style={styles.input}
                      value={weight}
                      onChangeText={setWeight}
                      keyboardType="decimal-pad"
                      placeholder="70"
                      placeholderTextColor={theme.colors.textTertiary}
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Target Weight (kg)</Text>
                  <TextInput
                    style={styles.input}
                    value={targetWeight}
                    onChangeText={setTargetWeight}
                    keyboardType="decimal-pad"
                    placeholder="65"
                    placeholderTextColor={theme.colors.textTertiary}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Activity Level</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scrollButtons}>
                    {[
                      { key: 'sedentary', label: 'Sedentary' },
                      { key: 'light', label: 'Light' },
                      { key: 'moderate', label: 'Moderate' },
                      { key: 'very_active', label: 'Very Active' },
                    ].map((activity) => (
                      <TouchableOpacity
                        key={activity.key}
                        style={[
                          styles.pillButton,
                          activityLevel === activity.key && styles.pillButtonActive,
                        ]}
                        onPress={() => setActivityLevel(activity.key as typeof activityLevel)}
                      >
                        <Text
                          style={[
                            styles.pillButtonText,
                            activityLevel === activity.key && styles.pillButtonTextActive,
                          ]}
                        >
                          {activity.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              </View>
            </ScrollView>
          )}

          {step === 'goals' && (
            <View style={styles.stepContainer}>
              <Text style={styles.stepTitle}>What are your goals?</Text>
              <Text style={styles.stepSubtitle}>Select one or more</Text>

              <View style={styles.goalsGrid}>
                <GoalCard
                  icon={<Scale size={32} color={goals.includes('weight_loss') ? theme.colors.text : theme.colors.primary} />}
                  title="Lose Weight"
                  description="Burn fat and get lean"
                  active={goals.includes('weight_loss')}
                  onPress={() => toggleGoal('weight_loss')}
                />
                <GoalCard
                  icon={<Activity size={32} color={goals.includes('muscle_gain') ? theme.colors.text : theme.colors.accent} />}
                  title="Build Muscle"
                  description="Gain strength and size"
                  active={goals.includes('muscle_gain')}
                  onPress={() => toggleGoal('muscle_gain')}
                />
                <GoalCard
                  icon={<Target size={32} color={goals.includes('maintenance') ? theme.colors.text : theme.colors.secondary} />}
                  title="Maintain"
                  description="Stay healthy and fit"
                  active={goals.includes('maintenance')}
                  onPress={() => toggleGoal('maintenance')}
                />
                <GoalCard
                  icon={<Activity size={32} color={goals.includes('athletic_performance') ? theme.colors.text : theme.colors.warning} />}
                  title="Performance"
                  description="Optimize for sports"
                  active={goals.includes('athletic_performance')}
                  onPress={() => toggleGoal('athletic_performance')}
                />
              </View>
            </View>
          )}

          {step === 'apiKey' && (
            <View style={styles.stepContainer}>
              <Text style={styles.stepTitle}>Connect AI</Text>
              <Text style={styles.stepSubtitle}>
                Enter your Google Gemini API key to enable AI features
              </Text>

              <View style={styles.apiKeyInfo}>
                <Text style={styles.apiKeyInfoText}>
                  🔒 Your API key is stored securely on your device only
                </Text>
                <Text style={styles.apiKeyInfoText}>
                  Get a free API key from: ai.google.dev
                </Text>
              </View>

              <View style={styles.formContainer}>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>API Key</Text>
                  <TextInput
                    style={[styles.input, styles.apiKeyInput]}
                    value={apiKey}
                    onChangeText={setApiKey}
                    placeholder="AIza..."
                    placeholderTextColor={theme.colors.textTertiary}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>
              </View>
            </View>
          )}
        </Animated.View>

        <View style={styles.footer}>
          {step !== 'welcome' && (
            <View style={styles.progressDots}>
              <View style={[styles.dot, (step === 'profile' || step === 'goals' || step === 'apiKey') && styles.dotActive]} />
              <View style={[styles.dot, (step === 'goals' || step === 'apiKey') && styles.dotActive]} />
              <View style={[styles.dot, step === 'apiKey' && styles.dotActive]} />
            </View>
          )}
          
          <TouchableOpacity
            style={[styles.nextButton, !canProceed() && styles.nextButtonDisabled]}
            onPress={handleNext}
            disabled={!canProceed() || loading}
          >
            {loading ? (
              <ActivityIndicator color={theme.colors.text} />
            ) : (
              <Text style={styles.nextButtonText}>
                {step === 'apiKey' ? 'Complete' : step === 'welcome' ? 'Get Started' : 'Continue'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}

interface FeatureItemProps {
  icon: string;
  title: string;
  description: string;
}

const FeatureItem: React.FC<FeatureItemProps> = ({ icon, title, description }) => (
  <View style={styles.featureItem}>
    <Text style={styles.featureIcon}>{icon}</Text>
    <View style={styles.featureContent}>
      <Text style={styles.featureTitle}>{title}</Text>
      <Text style={styles.featureDescription}>{description}</Text>
    </View>
  </View>
);

interface GoalCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  active: boolean;
  onPress: () => void;
}

const GoalCard: React.FC<GoalCardProps> = ({ icon, title, description, active, onPress }) => (
  <TouchableOpacity
    style={[styles.goalCard, active && styles.goalCardActive]}
    onPress={onPress}
  >
    {active && (
      <View style={styles.goalCheckmark}>
        <Check size={16} color={theme.colors.text} strokeWidth={3} />
      </View>
    )}
    <View style={styles.goalIcon}>{icon}</View>
    <Text style={[styles.goalTitle, active && styles.goalTitleActive]}>{title}</Text>
    <Text style={[styles.goalDescription, active && styles.goalDescriptionActive]}>
      {description}
    </Text>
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
  content: {
    flex: 1,
  },
  stepContainer: {
    flex: 1,
    padding: theme.spacing.lg,
  },
  
  iconContainer: {
    alignItems: 'center',
    marginVertical: theme.spacing.xxl,
  },
  iconGradient: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  title: {
    fontSize: 36,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    textAlign: 'center',
    marginBottom: theme.spacing.sm,
  },
  subtitle: {
    fontSize: theme.fontSize.lg,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: theme.spacing.xl,
    lineHeight: 24,
  },
  
  featuresContainer: {
    marginTop: theme.spacing.lg,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  featureIcon: {
    fontSize: 32,
    marginRight: theme.spacing.md,
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
    marginBottom: 2,
  },
  featureDescription: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  
  stepTitle: {
    fontSize: 28,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  stepSubtitle: {
    fontSize: theme.fontSize.base,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.lg,
  },
  
  formContainer: {
    marginTop: theme.spacing.md,
  },
  inputGroup: {
    marginBottom: theme.spacing.md,
  },
  label: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  input: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  row: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  halfWidth: {
    flex: 1,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
  },
  optionButton: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  optionButtonActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  optionButtonText: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textSecondary,
  },
  optionButtonTextActive: {
    color: theme.colors.text,
  },
  scrollButtons: {
    flexDirection: 'row',
  },
  pillButton: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.full,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    marginRight: theme.spacing.xs,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  pillButtonActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  pillButtonText: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textSecondary,
  },
  pillButtonTextActive: {
    color: theme.colors.text,
  },
  
  goalsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.md,
    marginTop: theme.spacing.md,
  },
  goalCard: {
    width: '47%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: theme.colors.border,
    position: 'relative',
  },
  goalCardActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  goalCheckmark: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: theme.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalIcon: {
    marginBottom: theme.spacing.sm,
  },
  goalTitle: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: 4,
    textAlign: 'center',
  },
  goalTitleActive: {
    color: theme.colors.text,
  },
  goalDescription: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  goalDescriptionActive: {
    color: theme.colors.text + 'CC',
  },
  
  apiKeyInfo: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  apiKeyInfoText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  apiKeyInput: {
    fontFamily: 'monospace',
  },
  
  footer: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xl,
  },
  progressDots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.md,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.surfaceLight,
  },
  dotActive: {
    backgroundColor: theme.colors.primary,
  },
  nextButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
    ...theme.shadows.md,
  },
  nextButtonDisabled: {
    backgroundColor: theme.colors.surfaceLight,
    opacity: 0.5,
  },
  nextButtonText: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  
  completeContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: theme.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.lg,
  },
  completeTitle: {
    fontSize: 36,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  completeSubtitle: {
    fontSize: theme.fontSize.lg,
    color: theme.colors.textSecondary,
  },
});
