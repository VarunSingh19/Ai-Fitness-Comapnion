import { router, useLocalSearchParams } from 'expo-router';
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChefHat, Clock, DollarSign, Sparkles } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

import { theme } from '@/constants/theme';
import { reverseEngineerRecipe } from '@/utils/gemini';
import type { RecipeReconstruction, HealthierVersion } from '@/types';

export default function RecipeDetailScreen() {
  const params = useLocalSearchParams();
  const imageUri = params.imageUri as string;
  const foodItemsStr = params.foodItems as string;
  const foodItems = useMemo(() => foodItemsStr ? JSON.parse(foodItemsStr) : [], [foodItemsStr]);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [recipe, setRecipe] = useState<RecipeReconstruction | null>(null);
  const [healthierVersion, setHealthierVersion] = useState<HealthierVersion | null>(null);
  const [showHealthier, setShowHealthier] = useState<boolean>(false);

  const generateRecipe = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(imageUri);
      const blob = await response.blob();
      const base64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = reader.result as string;
          resolve(result.split(',')[1]);
        };
        reader.readAsDataURL(blob);
      });

      const result = await reverseEngineerRecipe(base64, foodItems.join(', '));
      
      setRecipe(result.recipe);
      setHealthierVersion(result.healthierAlternative);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      console.error('Recipe generation error:', err);
      setError('Failed to generate recipe. Please try again.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  }, [imageUri, foodItems]);

  useEffect(() => {
    generateRecipe();
  }, [generateRecipe]);

  const currentRecipe = showHealthier && healthierVersion ? healthierVersion.recipe : recipe;

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[theme.colors.background, theme.colors.surface]}
        style={styles.gradient}
      />

      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={styles.loadingText}>Reverse engineering recipe with AI...</Text>
          </View>
        ) : error ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={generateRecipe}>
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : currentRecipe ? (
          <>
            <ScrollView
              style={styles.scrollView}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              <Image source={{ uri: imageUri }} style={styles.heroImage} />

              {healthierVersion && (
                <View style={styles.toggleContainer}>
                  <TouchableOpacity
                    style={[styles.toggleButton, !showHealthier && styles.toggleButtonActive]}
                    onPress={() => setShowHealthier(false)}
                  >
                    <Text style={[styles.toggleButtonText, !showHealthier && styles.toggleButtonTextActive]}>
                      Original
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.toggleButton, showHealthier && styles.toggleButtonActive]}
                    onPress={() => setShowHealthier(true)}
                  >
                    <Sparkles
                      size={16}
                      color={showHealthier ? theme.colors.text : theme.colors.textSecondary}
                    />
                    <Text style={[styles.toggleButtonText, showHealthier && styles.toggleButtonTextActive]}>
                      Healthier (-{healthierVersion.calorieReduction} cal)
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {showHealthier && healthierVersion && (
                <View style={styles.modificationsCard}>
                  <Text style={styles.cardTitle}>✨ Healthier Modifications</Text>
                  {healthierVersion.modifications.map((mod, index) => (
                    <View key={index} style={styles.modificationItem}>
                      <View style={styles.modificationDot} />
                      <Text style={styles.modificationText}>{mod}</Text>
                    </View>
                  ))}
                  <View style={styles.macroChanges}>
                    <Text style={styles.macroChangeLabel}>Macro Adjustments:</Text>
                    <View style={styles.macroChangeRow}>
                      <Text style={styles.macroChangeText}>
                        P: {healthierVersion.macroAdjustments.protein > 0 ? '+' : ''}
                        {healthierVersion.macroAdjustments.protein}g
                      </Text>
                      <Text style={styles.macroChangeText}>
                        C: {healthierVersion.macroAdjustments.carbs > 0 ? '+' : ''}
                        {healthierVersion.macroAdjustments.carbs}g
                      </Text>
                      <Text style={styles.macroChangeText}>
                        F: {healthierVersion.macroAdjustments.fats > 0 ? '+' : ''}
                        {healthierVersion.macroAdjustments.fats}g
                      </Text>
                    </View>
                  </View>
                </View>
              )}

              <View style={styles.infoCards}>
                <View style={styles.infoCard}>
                  <Clock size={20} color={theme.colors.primary} />
                  <Text style={styles.infoCardValue}>{currentRecipe.estimatedPrepTime}</Text>
                  <Text style={styles.infoCardLabel}>mins</Text>
                </View>
                <View style={styles.infoCard}>
                  <DollarSign size={20} color={theme.colors.accent} />
                  <Text style={styles.infoCardValue}>${currentRecipe.estimatedCost.toFixed(0)}</Text>
                  <Text style={styles.infoCardLabel}>cost</Text>
                </View>
                <View style={styles.infoCard}>
                  <ChefHat size={20} color={theme.colors.secondary} />
                  <Text style={styles.infoCardValue}>{currentRecipe.cookingMethods.length}</Text>
                  <Text style={styles.infoCardLabel}>methods</Text>
                </View>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>🛒 Ingredients</Text>
                <View style={styles.ingredientsList}>
                  {currentRecipe.ingredients.map((ingredient, index) => (
                    <View key={index} style={styles.ingredientItem}>
                      <View style={styles.ingredientCheckbox} />
                      <View style={styles.ingredientContent}>
                        <Text style={styles.ingredientName}>{ingredient.item}</Text>
                        <Text style={styles.ingredientQuantity}>{ingredient.quantity}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>👨‍🍳 Instructions</Text>
                <View style={styles.stepsList}>
                  {currentRecipe.steps.map((step, index) => (
                    <View key={index} style={styles.stepItem}>
                      <View style={styles.stepNumber}>
                        <Text style={styles.stepNumberText}>{index + 1}</Text>
                      </View>
                      <Text style={styles.stepText}>{step}</Text>
                    </View>
                  ))}
                </View>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>🔥 Cooking Methods</Text>
                <View style={styles.methodsList}>
                  {currentRecipe.cookingMethods.map((method, index) => (
                    <View key={index} style={styles.methodBadge}>
                      <Text style={styles.methodText}>{method}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </ScrollView>

            <View style={styles.footer}>
              <TouchableOpacity style={styles.closeButton} onPress={() => router.back()}>
                <Text style={styles.closeButtonText}>Close</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : null}
      </SafeAreaView>
    </View>
  );
}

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

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.xl,
  },
  loadingText: {
    marginTop: theme.spacing.md,
    fontSize: theme.fontSize.base,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },

  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.xl,
  },
  errorText: {
    fontSize: theme.fontSize.base,
    color: theme.colors.error,
    textAlign: 'center',
    marginBottom: theme.spacing.md,
  },
  retryButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
  },
  retryButtonText: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
  },

  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: theme.spacing.xl,
  },

  heroImage: {
    width: '100%',
    height: 250,
    backgroundColor: theme.colors.surfaceLight,
  },

  toggleContainer: {
    flexDirection: 'row',
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  toggleButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  toggleButtonActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  toggleButtonText: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textSecondary,
  },
  toggleButtonTextActive: {
    color: theme.colors.text,
  },

  modificationsCard: {
    margin: theme.spacing.md,
    marginTop: 0,
    backgroundColor: theme.colors.accent + '20',
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.accent + '40',
  },
  cardTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  modificationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xs,
  },
  modificationDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.accent,
    marginTop: 7,
  },
  modificationText: {
    flex: 1,
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
    lineHeight: 20,
  },
  macroChanges: {
    marginTop: theme.spacing.sm,
    paddingTop: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.accent + '40',
  },
  macroChangeLabel: {
    fontSize: theme.fontSize.xs,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  macroChangeRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  macroChangeText: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.medium,
    color: theme.colors.accent,
  },

  infoCards: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
  },
  infoCard: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.sm,
    alignItems: 'center',
  },
  infoCardValue: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginTop: theme.spacing.xs,
  },
  infoCardLabel: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textSecondary,
  },

  section: {
    padding: theme.spacing.md,
  },
  sectionTitle: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },

  ingredientsList: {
    gap: theme.spacing.sm,
  },
  ingredientItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.sm,
  },
  ingredientCheckbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  ingredientContent: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ingredientName: {
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
    fontWeight: theme.fontWeight.medium,
  },
  ingredientQuantity: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },

  stepsList: {
    gap: theme.spacing.md,
  },
  stepItem: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  stepText: {
    flex: 1,
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
    lineHeight: 22,
    paddingTop: 5,
  },

  methodsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  methodBadge: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.full,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  methodText: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.medium,
    color: theme.colors.text,
  },

  footer: {
    padding: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  closeButton: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textSecondary,
  },
});
