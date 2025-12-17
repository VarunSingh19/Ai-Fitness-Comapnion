import { router } from 'expo-router';
import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  ScrollView,
  Platform,
  Modal,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Camera, Image as ImageIcon, X, Sparkles, ChefHat } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';

import { useApp } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { analyzeFoodImage } from '@/utils/gemini';
import type { FoodAnalysis } from '@/types';

export default function AnalyzeMealScreen() {
  const { addMeal, updateStreak } = useApp();
  
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [analysis, setAnalysis] = useState<FoodAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showMindfulPrompt, setShowMindfulPrompt] = useState<boolean>(false);
  const [hungerLevel, setHungerLevel] = useState<number>(5);

  const pickImage = async (useCamera: boolean) => {
    try {
      const permission = useCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        setError('Permission required to access ' + (useCamera ? 'camera' : 'photos'));
        return;
      }

      const result = useCamera
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.8,
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.8,
          });

      if (!result.canceled && result.assets[0]) {
        setImageUri(result.assets[0].uri);
        setError(null);
        analyzeImage(result.assets[0].uri);
      }
    } catch (err) {
      console.error('Image picker error:', err);
      setError('Failed to pick image');
    }
  };

  const analyzeImage = async (uri: string) => {
    setAnalyzing(true);
    setError(null);

    try {
      if (Platform.OS === 'web') {
        const response = await fetch(uri);
        const blob = await response.blob();
        const base64 = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const result = reader.result as string;
            resolve(result.split(',')[1]);
          };
          reader.readAsDataURL(blob);
        });

        const aiResult = await analyzeFoodImage(base64);
        
        const foodAnalysis: FoodAnalysis = {
          id: Date.now().toString(),
          imageUri: uri,
          timestamp: new Date().toISOString(),
          foodItems: aiResult.foodItems || [],
          calories: aiResult.calories || 0,
          protein: aiResult.protein || 0,
          carbs: aiResult.carbs || 0,
          fats: aiResult.fats || 0,
          mealType: aiResult.mealType || 'snack',
          portionSize: aiResult.portionSize || 'medium',
          healthScore: aiResult.healthScore || 5,
        };

        setAnalysis(foodAnalysis);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        const response = await fetch(uri);
        const blob = await response.blob();
        const base64 = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const result = reader.result as string;
            resolve(result.split(',')[1]);
          };
          reader.readAsDataURL(blob);
        });

        const aiResult = await analyzeFoodImage(base64);
        
        const foodAnalysis: FoodAnalysis = {
          id: Date.now().toString(),
          imageUri: uri,
          timestamp: new Date().toISOString(),
          foodItems: aiResult.foodItems || [],
          calories: aiResult.calories || 0,
          protein: aiResult.protein || 0,
          carbs: aiResult.carbs || 0,
          fats: aiResult.fats || 0,
          mealType: aiResult.mealType || 'snack',
          portionSize: aiResult.portionSize || 'medium',
          healthScore: aiResult.healthScore || 5,
        };

        setAnalysis(foodAnalysis);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (err) {
      console.error('Analysis error:', err);
      setError('Failed to analyze meal. Please try again.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setAnalyzing(false);
    }
  };

  useEffect(() => {
    if (analysis) {
      const currentHour = new Date().getHours();
      const isOffMealTime = (currentHour < 7 || currentHour > 21 || 
                             (currentHour > 10 && currentHour < 12) ||
                             (currentHour > 14 && currentHour < 17));
      
      if (analysis.mealType === 'snack' && isOffMealTime) {
        setShowMindfulPrompt(true);
      }
    }
  }, [analysis]);

  const handleSaveMeal = async () => {
    if (!analysis) return;

    try {
      await addMeal(analysis);
      await updateStreak('daily_log', true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch (err) {
      console.error('Save meal error:', err);
      setError('Failed to save meal');
    }
  };
  
  const handleMindfulContinue = () => {
    setShowMindfulPrompt(false);
  };
  
  const handleMindfulDelay = () => {
    setShowMindfulPrompt(false);
    setImageUri(null);
    setAnalysis(null);
  };

  const handleViewRecipe = () => {
    if (!analysis) return;
    router.push({
      pathname: '/recipe-detail',
      params: { 
        imageUri: analysis.imageUri,
        foodItems: JSON.stringify(analysis.foodItems),
      },
    });
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[theme.colors.background, theme.colors.surface]}
        style={styles.gradient}
      />

      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Analyze Meal</Text>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => router.back()}
          >
            <X size={24} color={theme.colors.text} />
          </TouchableOpacity>
        </View>

        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {!imageUri ? (
            <View style={styles.emptyState}>
              <View style={styles.iconCircle}>
                <Sparkles size={48} color={theme.colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>AI Food Analysis</Text>
              <Text style={styles.emptySubtitle}>
                Take a photo or choose from gallery to get instant nutrition breakdown
              </Text>

              <View style={styles.buttonContainer}>
                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={() => pickImage(true)}
                >
                  <Camera size={24} color={theme.colors.text} />
                  <Text style={styles.primaryButtonText}>Take Photo</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.secondaryButton}
                  onPress={() => pickImage(false)}
                >
                  <ImageIcon size={24} color={theme.colors.primary} />
                  <Text style={styles.secondaryButtonText}>Choose Photo</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={styles.resultContainer}>
              <Image source={{ uri: imageUri }} style={styles.foodImage} />

              {analyzing ? (
                <View style={styles.analyzingContainer}>
                  <ActivityIndicator size="large" color={theme.colors.primary} />
                  <Text style={styles.analyzingText}>Analyzing with AI...</Text>
                </View>
              ) : error ? (
                <View style={styles.errorContainer}>
                  <Text style={styles.errorText}>{error}</Text>
                  <TouchableOpacity
                    style={styles.retryButton}
                    onPress={() => analyzeImage(imageUri)}
                  >
                    <Text style={styles.retryButtonText}>Retry</Text>
                  </TouchableOpacity>
                </View>
              ) : analysis ? (
                <View style={styles.analysisContainer}>
                  <View style={styles.healthScoreContainer}>
                    <Text style={styles.healthScoreLabel}>Health Score</Text>
                    <View style={styles.healthScoreBadge}>
                      <Text style={styles.healthScoreValue}>{analysis.healthScore}</Text>
                      <Text style={styles.healthScoreMax}>/10</Text>
                    </View>
                  </View>

                  <View style={styles.nutritionCard}>
                    <Text style={styles.cardTitle}>Nutrition Facts</Text>
                    <View style={styles.calorieRow}>
                      <Text style={styles.calorieLabel}>Calories</Text>
                      <Text style={styles.calorieValue}>{analysis.calories}</Text>
                    </View>

                    <View style={styles.macrosRow}>
                      <MacroItem label="Protein" value={analysis.protein} color={theme.colors.protein} />
                      <MacroItem label="Carbs" value={analysis.carbs} color={theme.colors.carbs} />
                      <MacroItem label="Fats" value={analysis.fats} color={theme.colors.fats} />
                    </View>
                  </View>

                  <View style={styles.foodItemsCard}>
                    <Text style={styles.cardTitle}>Detected Foods</Text>
                    <View style={styles.foodItemsList}>
                      {analysis.foodItems.map((item, index) => (
                        <View key={index} style={styles.foodItem}>
                          <View style={styles.foodItemDot} />
                          <Text style={styles.foodItemText}>{item}</Text>
                        </View>
                      ))}
                    </View>
                  </View>

                  <TouchableOpacity
                    style={styles.recipeButton}
                    onPress={handleViewRecipe}
                  >
                    <ChefHat size={20} color={theme.colors.text} />
                    <Text style={styles.recipeButtonText}>View Recipe & Healthier Version</Text>
                  </TouchableOpacity>

                  <View style={styles.actionButtons}>
                    <TouchableOpacity
                      style={styles.secondaryActionButton}
                      onPress={() => {
                        setImageUri(null);
                        setAnalysis(null);
                        setError(null);
                      }}
                    >
                      <Text style={styles.secondaryActionButtonText}>Take Another</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.primaryActionButton}
                      onPress={handleSaveMeal}
                    >
                      <Text style={styles.primaryActionButtonText}>Save Meal</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : null}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>

      <Modal visible={showMindfulPrompt} transparent animationType="fade">
        <View style={styles.mindfulOverlay}>
          <View style={styles.mindfulContent}>
            <Text style={styles.mindfulEmoji}>🤔</Text>
            <Text style={styles.mindfulTitle}>Mindful Eating Check</Text>
            <Text style={styles.mindfulSubtitle}>
              Before logging this snack, let&apos;s check in with yourself.
            </Text>

            <View style={styles.mindfulQuestion}>
              <Text style={styles.mindfulQuestionText}>
                How hungry are you right now?
              </Text>
              <Text style={styles.mindfulQuestionValue}>{hungerLevel}/10</Text>
            </View>

            <View style={styles.hungerSlider}>
              {[...Array(10)].map((_, i) => (
                <TouchableOpacity
                  key={i}
                  style={[
                    styles.hungerButton,
                    hungerLevel >= i + 1 && styles.hungerButtonActive,
                  ]}
                  onPress={() => setHungerLevel(i + 1)}
                >
                  <Text
                    style={[
                      styles.hungerButtonText,
                      hungerLevel >= i + 1 && styles.hungerButtonTextActive,
                    ]}
                  >
                    {i + 1}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {hungerLevel < 5 && (
              <View style={styles.mindfulTip}>
                <Text style={styles.mindfulTipText}>
                  💡 Seems like emotional eating. Try: 10-min walk, drink water, or call a friend. Still want it in 10 min? Log it guilt-free!
                </Text>
              </View>
            )}

            <View style={styles.mindfulActions}>
              {hungerLevel < 5 && (
                <TouchableOpacity
                  style={styles.mindfulDelayButton}
                  onPress={handleMindfulDelay}
                >
                  <Text style={styles.mindfulDelayButtonText}>Wait 10 Min</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[
                  styles.mindfulContinueButton,
                  hungerLevel < 5 && styles.mindfulContinueButtonSecondary,
                ]}
                onPress={handleMindfulContinue}
              >
                <Text style={styles.mindfulContinueButtonText}>Continue Anyway</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

interface MacroItemProps {
  label: string;
  value: number;
  color: string;
}

const MacroItem: React.FC<MacroItemProps> = ({ label, value, color }) => (
  <View style={styles.macroItem}>
    <View style={[styles.macroColorDot, { backgroundColor: color }]} />
    <Text style={styles.macroLabel}>{label}</Text>
    <Text style={styles.macroValue}>{Math.round(value)}g</Text>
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
  
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  headerTitle: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: theme.spacing.md,
  },

  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.xxl * 2,
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: theme.colors.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.lg,
  },
  emptyTitle: {
    fontSize: theme.fontSize.xxl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  emptySubtitle: {
    fontSize: theme.fontSize.base,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: theme.spacing.xl,
    paddingHorizontal: theme.spacing.lg,
    lineHeight: 22,
  },

  buttonContainer: {
    width: '100%',
    gap: theme.spacing.md,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    ...theme.shadows.md,
  },
  primaryButtonText: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  secondaryButton: {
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
  secondaryButtonText: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.primary,
  },

  resultContainer: {
    gap: theme.spacing.md,
  },
  foodImage: {
    width: '100%',
    height: 300,
    borderRadius: theme.borderRadius.lg,
    backgroundColor: theme.colors.surfaceLight,
  },

  analyzingContainer: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl,
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  analyzingText: {
    fontSize: theme.fontSize.base,
    color: theme.colors.textSecondary,
    fontWeight: theme.fontWeight.medium,
  },

  errorContainer: {
    backgroundColor: theme.colors.error + '20',
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  errorText: {
    fontSize: theme.fontSize.base,
    color: theme.colors.error,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: theme.colors.error,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
  },
  retryButtonText: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
  },

  analysisContainer: {
    gap: theme.spacing.md,
  },
  healthScoreContainer: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  healthScoreLabel: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textSecondary,
  },
  healthScoreBadge: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  healthScoreValue: {
    fontSize: 32,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.accent,
  },
  healthScoreMax: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.medium,
    color: theme.colors.textTertiary,
  },

  nutritionCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
  },
  cardTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  calorieRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: theme.spacing.md,
    marginBottom: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  calorieLabel: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.medium,
    color: theme.colors.textSecondary,
  },
  calorieValue: {
    fontSize: theme.fontSize.xxl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.primary,
  },

  macrosRow: {
    gap: theme.spacing.sm,
  },
  macroItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  macroColorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  macroLabel: {
    flex: 1,
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.medium,
    color: theme.colors.textSecondary,
  },
  macroValue: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },

  foodItemsCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
  },
  foodItemsList: {
    gap: theme.spacing.sm,
  },
  foodItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  foodItemDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.primary,
  },
  foodItemText: {
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
    flex: 1,
  },

  recipeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.secondary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
  },
  recipeButtonText: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
  },

  actionButtons: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginTop: theme.spacing.md,
  },
  secondaryActionButton: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  secondaryActionButtonText: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textSecondary,
  },
  primaryActionButton: {
    flex: 1,
    backgroundColor: theme.colors.accent,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
    ...theme.shadows.md,
  },
  primaryActionButtonText: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  
  mindfulOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  mindfulContent: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.xl,
    padding: theme.spacing.xl,
    width: '100%',
    maxWidth: 400,
  },
  mindfulEmoji: {
    fontSize: 48,
    textAlign: 'center',
    marginBottom: theme.spacing.md,
  },
  mindfulTitle: {
    fontSize: theme.fontSize.xxl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    textAlign: 'center',
    marginBottom: theme.spacing.sm,
  },
  mindfulSubtitle: {
    fontSize: theme.fontSize.base,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: theme.spacing.lg,
    lineHeight: 22,
  },
  mindfulQuestion: {
    marginBottom: theme.spacing.md,
  },
  mindfulQuestionText: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
    textAlign: 'center',
    marginBottom: theme.spacing.xs,
  },
  mindfulQuestionValue: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.accent,
    textAlign: 'center',
  },
  hungerSlider: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.lg,
  },
  hungerButton: {
    flex: 1,
    aspectRatio: 1,
    backgroundColor: theme.colors.surfaceLight,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hungerButtonActive: {
    backgroundColor: theme.colors.accent,
  },
  hungerButtonText: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textTertiary,
  },
  hungerButtonTextActive: {
    color: theme.colors.text,
  },
  mindfulTip: {
    backgroundColor: theme.colors.info + '20',
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  mindfulTipText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
    lineHeight: 20,
  },
  mindfulActions: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  mindfulDelayButton: {
    flex: 1,
    backgroundColor: theme.colors.warning + '20',
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
  },
  mindfulDelayButtonText: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.warning,
  },
  mindfulContinueButton: {
    flex: 1,
    backgroundColor: theme.colors.accent,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
  },
  mindfulContinueButtonSecondary: {
    backgroundColor: theme.colors.surfaceLight,
  },
  mindfulContinueButtonText: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
  },
});
