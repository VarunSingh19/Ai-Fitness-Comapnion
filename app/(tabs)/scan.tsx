import { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { Stack } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Mic, Menu, X, Info, AlertCircle, CheckCircle } from 'lucide-react-native';
import { useMutation } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';

import { theme } from '@/constants/theme';
import { useApp } from '@/contexts/AppContext';
import { analyzeWithGemini } from '@/utils/gemini';

type ScanMode = 'voice' | 'menu' | 'product';

interface ProductAnalysis {
  name: string;
  brand: string;
  rating: number;
  nutritionScore: number;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  ingredients: string[];
  pros: string[];
  cons: string[];
  alternatives: string[];
  priceValue: string;
  recommendation: string;
  servingSize: string;
}

interface MenuAnalysis {
  restaurantName: string;
  items: {
    name: string;
    estimatedCalories: number;
    protein: number;
    carbs: number;
    fats: number;
    healthRating: number;
    modifications: string[];
    warnings: string[];
  }[];
  bestChoices: string[];
  recommendations: string[];
}

export default function ScanScreen() {
  const { apiKey, profile, addMeal } = useApp();
  const [mode, setMode] = useState<ScanMode | null>(null);
  const [voiceInput, setVoiceInput] = useState('');
  const [productResult, setProductResult] = useState<ProductAnalysis | null>(null);
  const [menuResult, setMenuResult] = useState<MenuAnalysis | null>(null);
  const [showResults, setShowResults] = useState(false);

  const analyzeProductImage = useMutation({
    mutationFn: async (imageUri: string) => {
      if (!apiKey) throw new Error('API key not configured');

      const prompt = `Analyze this food/nutrition product image.

Provide detailed analysis:
1. Product name and brand
2. Overall rating (1-10) based on nutrition quality
3. Nutrition score (1-10) considering ingredients
4. Macros per serving: calories, protein, carbs, fats
5. Serving size
6. Key ingredients list
7. Pros (3 points)
8. Cons (3 points)
9. Better alternative products (3 suggestions)
10. Price-to-value assessment
11. Final recommendation for user with goals: ${profile?.goals.join(', ')}

Format as JSON with keys: name, brand, rating, nutritionScore, calories, protein, carbs, fats, servingSize, ingredients[], pros[], cons[], alternatives[], priceValue, recommendation`;

      const result = await analyzeWithGemini(prompt, apiKey, imageUri);
      const parsed = JSON.parse(result.replace(/```json\n?|```/g, ''));
      return parsed as ProductAnalysis;
    },
    onSuccess: (data) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setProductResult(data);
      setShowResults(true);
    },
    onError: (error) => {
      console.error('Product analysis error:', error);
      Alert.alert('Analysis Failed', 'Could not analyze product. Try again with a clearer image.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  const analyzeVoiceInput = useMutation({
    mutationFn: async (text: string) => {
      if (!apiKey) throw new Error('API key not configured');
      if (!text.trim()) throw new Error('No voice input provided');

      const prompt = `Parse this meal description into structured data:
"${text}"

Extract:
1. Food items (array of strings)
2. Estimated quantities
3. Total calories
4. Protein (g)
5. Carbs (g)
6. Fats (g)
7. Meal type (breakfast/lunch/dinner/snack/pre_workout/post_workout)
8. Portion size (small/medium/large)

User profile: ${profile?.goals.join(', ')}, daily calories: ${profile?.dailyCalories}

Format as JSON with keys: foodItems[], calories, protein, carbs, fats, mealType, portionSize, confirmation (friendly message asking user to confirm)`;

      const result = await analyzeWithGemini(prompt, apiKey);
      return JSON.parse(result.replace(/```json\n?|```/g, ''));
    },
    onSuccess: (data) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        'Confirm Meal',
        `${data.confirmation}\n\nCalories: ${data.calories}\nProtein: ${data.protein}g\nCarbs: ${data.carbs}g\nFats: ${data.fats}g`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Confirm',
            onPress: () => {
              addMeal({
                id: Date.now().toString(),
                imageUri: '',
                timestamp: new Date().toISOString(),
                foodItems: data.foodItems,
                calories: data.calories,
                protein: data.protein,
                carbs: data.carbs,
                fats: data.fats,
                mealType: data.mealType,
                portionSize: data.portionSize,
                healthScore: 7,
              });
              setVoiceInput('');
              setMode(null);
              Alert.alert('Success', 'Meal logged successfully!');
            },
          },
        ]
      );
    },
    onError: (error) => {
      console.error('Voice analysis error:', error);
      Alert.alert('Analysis Failed', 'Could not parse meal description. Try again.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  const analyzeMenuImage = useMutation({
    mutationFn: async (imageUri: string) => {
      if (!apiKey) throw new Error('API key not configured');

      const prompt = `Analyze this restaurant menu image.

User profile:
- Goals: ${profile?.goals.join(', ')}
- Daily calories: ${profile?.dailyCalories}
- Daily protein: ${profile?.dailyProtein}g

Provide:
1. Restaurant name (if visible)
2. All menu items with:
   - Name
   - Estimated calories
   - Estimated macros (protein, carbs, fats in grams)
   - Health rating (1-10)
   - Suggested modifications for healthier version
   - Allergen/ingredient warnings
3. Top 3 best choices for user's goals
4. Specific recommendations for ordering

Format as JSON with keys: restaurantName, items[], bestChoices[], recommendations[]`;

      const result = await analyzeWithGemini(prompt, apiKey, imageUri);
      const parsed = JSON.parse(result.replace(/```json\n?|```/g, ''));
      return parsed as MenuAnalysis;
    },
    onSuccess: (data) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setMenuResult(data);
      setShowResults(true);
    },
    onError: (error) => {
      console.error('Menu analysis error:', error);
      Alert.alert('Analysis Failed', 'Could not analyze menu. Make sure text is clearly visible.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  const pickProductImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      analyzeProductImage.mutate(result.assets[0].uri);
    }
  };

  const pickMenuImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      analyzeMenuImage.mutate(result.assets[0].uri);
    }
  };

  const getRatingColor = (rating: number) => {
    if (rating >= 8) return theme.colors.success;
    if (rating >= 6) return theme.colors.warning;
    return theme.colors.error;
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Smart Scanner' }} />
      
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.heading}>Quick Actions</Text>
        
        <View style={styles.actionsGrid}>
          <TouchableOpacity
            style={[styles.actionCard, styles.primaryAction]}
            onPress={() => setMode('product')}
            activeOpacity={0.7}
          >
            <View style={styles.actionIcon}>
              <Camera size={32} color={theme.colors.text} />
            </View>
            <Text style={styles.actionTitle}>Analyze Product</Text>
            <Text style={styles.actionDesc}>Scan nutrition labels</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionCard, styles.secondaryAction]}
            onPress={() => setMode('voice')}
            activeOpacity={0.7}
          >
            <View style={styles.actionIcon}>
              <Mic size={32} color={theme.colors.text} />
            </View>
            <Text style={styles.actionTitle}>Voice Log</Text>
            <Text style={styles.actionDesc}>Hands-free meal entry</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionCard, styles.accentAction]}
            onPress={() => setMode('menu')}
            activeOpacity={0.7}
          >
            <View style={styles.actionIcon}>
              <Menu size={32} color={theme.colors.text} />
            </View>
            <Text style={styles.actionTitle}>Menu Analyzer</Text>
            <Text style={styles.actionDesc}>Scan restaurant menus</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.infoBox}>
          <Info size={20} color={theme.colors.info} />
          <Text style={styles.infoText}>
            Get instant nutrition insights, product ratings, and smart recommendations
          </Text>
        </View>
      </ScrollView>

      <Modal
        visible={mode === 'voice'}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setMode(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Voice Meal Logging</Text>
              <TouchableOpacity onPress={() => setMode(null)}>
                <X size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalDescription}>
              Describe your meal naturally, e.g., &quot;I just ate 2 scrambled eggs with whole wheat toast and avocado&quot;
            </Text>

            <TextInput
              style={styles.voiceInput}
              placeholder="Type or speak your meal..."
              placeholderTextColor={theme.colors.textTertiary}
              value={voiceInput}
              onChangeText={setVoiceInput}
              multiline
              numberOfLines={4}
            />

            <TouchableOpacity
              style={[
                styles.submitButton,
                (!voiceInput.trim() || analyzeVoiceInput.isPending) && styles.submitButtonDisabled,
              ]}
              onPress={() => analyzeVoiceInput.mutate(voiceInput)}
              disabled={!voiceInput.trim() || analyzeVoiceInput.isPending}
            >
              {analyzeVoiceInput.isPending ? (
                <ActivityIndicator color={theme.colors.text} />
              ) : (
                <Text style={styles.submitButtonText}>Analyze & Log Meal</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        visible={mode === 'menu'}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setMode(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Restaurant Menu Analyzer</Text>
              <TouchableOpacity onPress={() => setMode(null)}>
                <X size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalDescription}>
              Take a photo of a restaurant menu to get personalized recommendations
            </Text>

            <TouchableOpacity
              style={styles.pickImageButton}
              onPress={pickMenuImage}
              disabled={analyzeMenuImage.isPending}
            >
              {analyzeMenuImage.isPending ? (
                <ActivityIndicator color={theme.colors.text} />
              ) : (
                <>
                  <Camera size={24} color={theme.colors.text} />
                  <Text style={styles.pickImageText}>Choose Menu Photo from Gallery</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        visible={mode === 'product'}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setMode(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Product Analyzer</Text>
              <TouchableOpacity onPress={() => setMode(null)}>
                <X size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalDescription}>
              Take a photo of a product nutrition label to get detailed analysis
            </Text>

            <TouchableOpacity
              style={styles.pickImageButton}
              onPress={pickProductImage}
              disabled={analyzeProductImage.isPending}
            >
              {analyzeProductImage.isPending ? (
                <ActivityIndicator color={theme.colors.text} />
              ) : (
                <>
                  <Camera size={24} color={theme.colors.text} />
                  <Text style={styles.pickImageText}>Choose Product Photo from Gallery</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showResults}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setShowResults(false)}
      >
        <View style={styles.resultsContainer}>
          <View style={styles.resultsHeader}>
            <Text style={styles.resultsTitle}>Analysis Results</Text>
            <TouchableOpacity onPress={() => {
              setShowResults(false);
              setProductResult(null);
              setMenuResult(null);
              setMode(null);
            }}>
              <X size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.resultsScroll} showsVerticalScrollIndicator={false}>
            {productResult && (
              <View style={styles.productResults}>
                <Text style={styles.productName}>{productResult.name}</Text>
                <Text style={styles.productBrand}>{productResult.brand}</Text>
                <Text style={styles.servingSize}>Serving: {productResult.servingSize}</Text>

                <View style={styles.ratingsRow}>
                  <View style={styles.ratingBox}>
                    <Text style={styles.ratingLabel}>Overall</Text>
                    <Text style={[styles.ratingValue, { color: getRatingColor(productResult.rating) }]}>
                      {productResult.rating}/10
                    </Text>
                  </View>
                  <View style={styles.ratingBox}>
                    <Text style={styles.ratingLabel}>Nutrition</Text>
                    <Text style={[styles.ratingValue, { color: getRatingColor(productResult.nutritionScore) }]}>
                      {productResult.nutritionScore}/10
                    </Text>
                  </View>
                </View>

                <View style={styles.macrosGrid}>
                  <View style={styles.macroItem}>
                    <Text style={styles.macroValue}>{productResult.calories}</Text>
                    <Text style={styles.macroLabel}>Calories</Text>
                  </View>
                  <View style={styles.macroItem}>
                    <Text style={[styles.macroValue, { color: theme.colors.protein }]}>
                      {productResult.protein}g
                    </Text>
                    <Text style={styles.macroLabel}>Protein</Text>
                  </View>
                  <View style={styles.macroItem}>
                    <Text style={[styles.macroValue, { color: theme.colors.carbs }]}>
                      {productResult.carbs}g
                    </Text>
                    <Text style={styles.macroLabel}>Carbs</Text>
                  </View>
                  <View style={styles.macroItem}>
                    <Text style={[styles.macroValue, { color: theme.colors.fats }]}>
                      {productResult.fats}g
                    </Text>
                    <Text style={styles.macroLabel}>Fats</Text>
                  </View>
                </View>

                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Pros</Text>
                  {productResult.pros.map((pro, idx) => (
                    <View key={idx} style={styles.listItem}>
                      <CheckCircle size={16} color={theme.colors.success} />
                      <Text style={styles.listText}>{pro}</Text>
                    </View>
                  ))}
                </View>

                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Cons</Text>
                  {productResult.cons.map((con, idx) => (
                    <View key={idx} style={styles.listItem}>
                      <AlertCircle size={16} color={theme.colors.error} />
                      <Text style={styles.listText}>{con}</Text>
                    </View>
                  ))}
                </View>

                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Better Alternatives</Text>
                  {productResult.alternatives.map((alt, idx) => (
                    <View key={idx} style={styles.alternativeItem}>
                      <Text style={styles.alternativeText}>{alt}</Text>
                    </View>
                  ))}
                </View>

                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Value Assessment</Text>
                  <Text style={styles.valueText}>{productResult.priceValue}</Text>
                </View>

                <View style={styles.recommendationBox}>
                  <Text style={styles.recommendationTitle}>Recommendation</Text>
                  <Text style={styles.recommendationText}>{productResult.recommendation}</Text>
                </View>
              </View>
            )}

            {menuResult && (
              <View style={styles.menuResults}>
                <Text style={styles.restaurantName}>{menuResult.restaurantName}</Text>

                <View style={styles.bestChoicesSection}>
                  <Text style={styles.sectionTitle}>🏆 Best Choices for You</Text>
                  {menuResult.bestChoices.map((choice, idx) => (
                    <View key={idx} style={styles.bestChoiceItem}>
                      <Text style={styles.bestChoiceText}>{choice}</Text>
                    </View>
                  ))}
                </View>

                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>All Menu Items</Text>
                  {menuResult.items.map((item, idx) => (
                    <View key={idx} style={styles.menuItem}>
                      <View style={styles.menuItemHeader}>
                        <Text style={styles.menuItemName}>{item.name}</Text>
                        <View style={[
                          styles.healthBadge,
                          { backgroundColor: getRatingColor(item.healthRating) },
                        ]}>
                          <Text style={styles.healthBadgeText}>{item.healthRating}/10</Text>
                        </View>
                      </View>
                      <View style={styles.menuItemMacros}>
                        <Text style={styles.menuMacroText}>{item.estimatedCalories} cal</Text>
                        <Text style={styles.menuMacroText}>P: {item.protein}g</Text>
                        <Text style={styles.menuMacroText}>C: {item.carbs}g</Text>
                        <Text style={styles.menuMacroText}>F: {item.fats}g</Text>
                      </View>
                      {item.modifications.length > 0 && (
                        <View style={styles.modificationsBox}>
                          <Text style={styles.modificationsTitle}>Modifications:</Text>
                          {item.modifications.map((mod, midx) => (
                            <Text key={midx} style={styles.modificationText}>• {mod}</Text>
                          ))}
                        </View>
                      )}
                    </View>
                  ))}
                </View>

                <View style={styles.recommendationsSection}>
                  <Text style={styles.sectionTitle}>💡 Recommendations</Text>
                  {menuResult.recommendations.map((rec, idx) => (
                    <Text key={idx} style={styles.recommendationItemText}>• {rec}</Text>
                  ))}
                </View>
              </View>
            )}
          </ScrollView>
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
  fullScreen: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: theme.spacing.md,
  },
  heading: {
    fontSize: theme.fontSize.xxl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.lg,
  },
  actionsGrid: {
    gap: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  actionCard: {
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.lg,
    ...theme.shadows.md,
  },
  primaryAction: {
    backgroundColor: theme.colors.primary,
  },
  secondaryAction: {
    backgroundColor: theme.colors.accent,
  },
  accentAction: {
    backgroundColor: theme.colors.secondary,
  },
  actionIcon: {
    marginBottom: theme.spacing.sm,
  },
  actionTitle: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  actionDesc: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
    opacity: 0.8,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.info,
  },
  infoText: {
    flex: 1,
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    lineHeight: 20,
  },
  scannerOverlay: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.xxl,
  },
  scannerHeader: {
    width: '100%',
    paddingHorizontal: theme.spacing.md,
  },
  closeButton: {
    width: 48,
    height: 48,
    borderRadius: theme.borderRadius.full,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scannerFrame: {
    width: 250,
    height: 250,
    borderWidth: 3,
    borderColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    backgroundColor: 'transparent',
  },
  scannerText: {
    fontSize: theme.fontSize.lg,
    color: theme.colors.text,
    fontWeight: theme.fontWeight.semibold,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.full,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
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
    marginBottom: theme.spacing.md,
  },
  modalTitle: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  modalDescription: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.lg,
    lineHeight: 20,
  },
  voiceInput: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
    minHeight: 120,
    textAlignVertical: 'top',
    marginBottom: theme.spacing.lg,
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
  pickImageButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
  },
  pickImageText: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
  },
  resultsContainer: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  resultsTitle: {
    fontSize: theme.fontSize.xxl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  resultsScroll: {
    flex: 1,
    padding: theme.spacing.lg,
  },
  productResults: {
    gap: theme.spacing.lg,
  },
  productName: {
    fontSize: theme.fontSize.xxl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  productBrand: {
    fontSize: theme.fontSize.lg,
    color: theme.colors.textSecondary,
  },
  servingSize: {
    fontSize: theme.fontSize.base,
    color: theme.colors.textTertiary,
    fontStyle: 'italic' as const,
  },
  ratingsRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  ratingBox: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
  },
  ratingLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  ratingValue: {
    fontSize: theme.fontSize.xxl,
    fontWeight: theme.fontWeight.bold,
  },
  macrosGrid: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  macroItem: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
  },
  macroValue: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  macroLabel: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textSecondary,
  },
  section: {
    gap: theme.spacing.sm,
  },
  sectionTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  listText: {
    flex: 1,
    fontSize: theme.fontSize.base,
    color: theme.colors.textSecondary,
    lineHeight: 22,
  },
  alternativeItem: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
  },
  alternativeText: {
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
  },
  valueText: {
    fontSize: theme.fontSize.base,
    color: theme.colors.textSecondary,
    lineHeight: 22,
  },
  recommendationBox: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
  },
  recommendationTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  recommendationText: {
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
    lineHeight: 22,
  },
  menuResults: {
    gap: theme.spacing.lg,
  },
  restaurantName: {
    fontSize: theme.fontSize.xxl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  bestChoicesSection: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.success,
  },
  bestChoiceItem: {
    paddingVertical: theme.spacing.xs,
  },
  bestChoiceText: {
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
    lineHeight: 22,
  },
  menuItem: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  menuItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  menuItemName: {
    flex: 1,
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
  },
  healthBadge: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
  },
  healthBadgeText: {
    fontSize: theme.fontSize.xs,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  menuItemMacros: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  menuMacroText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  modificationsBox: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.sm,
    gap: theme.spacing.xs,
  },
  modificationsTitle: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textSecondary,
  },
  modificationText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  recommendationsSection: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.info,
  },
  recommendationItemText: {
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
    lineHeight: 22,
    paddingVertical: theme.spacing.xs,
  },
});
