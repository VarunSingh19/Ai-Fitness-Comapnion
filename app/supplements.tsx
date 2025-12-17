import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Plus, X, Pill, DollarSign, Clock, TrendingUp } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useMutation } from '@tanstack/react-query';

import { theme } from '@/constants/theme';
import { useApp } from '@/contexts/AppContext';
import { analyzeSupplementStack, initializeGemini } from '@/utils/gemini';
import type { Supplement } from '@/types';

export default function SupplementsScreen() {
  const { profile, apiKey, supplements, addSupplement, deleteSupplement } = useApp();
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [analysis, setAnalysis] = useState<any>(null);
  const [newSupplement, setNewSupplement] = useState<Partial<Supplement>>({
    name: '',
    dosage: '',
    timing: 'morning',
    purpose: '',
    cost: 0,
  });

  const analyzeStackMutation = useMutation({
    mutationFn: async () => {
      if (!apiKey || !profile) throw new Error('API key or profile not available');
      initializeGemini(apiKey);
      const result = await analyzeSupplementStack(supplements, profile);
      return result;
    },
    onSuccess: (data) => {
      setAnalysis(data);
      setShowAnalysis(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
    onError: () => {
      Alert.alert('Error', 'Failed to analyze supplement stack');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  const handleAddSupplement = async () => {
    if (!newSupplement.name || !newSupplement.dosage) {
      Alert.alert('Missing Info', 'Please fill in supplement name and dosage');
      return;
    }

    const supplement: Supplement = {
      id: Date.now().toString(),
      name: newSupplement.name,
      dosage: newSupplement.dosage,
      timing: newSupplement.timing || 'morning',
      purpose: newSupplement.purpose || '',
      cost: newSupplement.cost || 0,
      startDate: new Date().toISOString(),
    };

    await addSupplement(supplement);
    setNewSupplement({ name: '', dosage: '', timing: 'morning', purpose: '', cost: 0 });
    setShowAddModal(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleDeleteSupplement = (id: string) => {
    Alert.alert('Delete Supplement', 'Are you sure you want to remove this supplement?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteSupplement(id);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        },
      },
    ]);
  };

  const totalMonthlyCost = supplements.reduce((sum, s) => sum + s.cost, 0);

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <X size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Supplements</Text>
          <TouchableOpacity onPress={() => setShowAddModal(true)} style={styles.addButton}>
            <Plus size={24} color={theme.colors.primary} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {supplements.length > 0 && (
            <>
              <View style={styles.summaryCard}>
                <View style={styles.summaryRow}>
                  <Pill size={20} color={theme.colors.primary} />
                  <Text style={styles.summaryLabel}>Total Supplements</Text>
                  <Text style={styles.summaryValue}>{supplements.length}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <DollarSign size={20} color={theme.colors.accent} />
                  <Text style={styles.summaryLabel}>Monthly Cost</Text>
                  <Text style={styles.summaryValue}>${totalMonthlyCost.toFixed(0)}</Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.analyzeButton}
                onPress={() => analyzeStackMutation.mutate()}
                disabled={analyzeStackMutation.isPending}
              >
                {analyzeStackMutation.isPending ? (
                  <ActivityIndicator color={theme.colors.text} />
                ) : (
                  <>
                    <TrendingUp size={20} color={theme.colors.text} />
                    <Text style={styles.analyzeButtonText}>Analyze Supplement Stack</Text>
                  </>
                )}
              </TouchableOpacity>
            </>
          )}

          <Text style={styles.sectionTitle}>Your Supplements</Text>
          
          {supplements.length === 0 ? (
            <View style={styles.emptyState}>
              <Pill size={48} color={theme.colors.textTertiary} />
              <Text style={styles.emptyText}>No supplements added yet</Text>
              <Text style={styles.emptySubtext}>Tap + to add your first supplement</Text>
            </View>
          ) : (
            supplements.map((supplement) => (
              <View key={supplement.id} style={styles.supplementCard}>
                <View style={styles.supplementHeader}>
                  <View style={styles.supplementInfo}>
                    <Text style={styles.supplementName}>{supplement.name}</Text>
                    <Text style={styles.supplementDosage}>{supplement.dosage}</Text>
                  </View>
                  <TouchableOpacity onPress={() => handleDeleteSupplement(supplement.id)}>
                    <X size={20} color={theme.colors.error} />
                  </TouchableOpacity>
                </View>

                <View style={styles.supplementDetails}>
                  <View style={styles.supplementDetail}>
                    <Clock size={16} color={theme.colors.textSecondary} />
                    <Text style={styles.supplementDetailText}>{supplement.timing.replace('_', ' ')}</Text>
                  </View>
                  {supplement.cost > 0 && (
                    <View style={styles.supplementDetail}>
                      <DollarSign size={16} color={theme.colors.textSecondary} />
                      <Text style={styles.supplementDetailText}>${supplement.cost}/mo</Text>
                    </View>
                  )}
                </View>

                {supplement.purpose && (
                  <Text style={styles.supplementPurpose}>{supplement.purpose}</Text>
                )}
              </View>
            ))
          )}
        </ScrollView>
      </SafeAreaView>

      <Modal visible={showAddModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Supplement</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <X size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.input}
              placeholder="Supplement Name"
              placeholderTextColor={theme.colors.textTertiary}
              value={newSupplement.name}
              onChangeText={(text) => setNewSupplement({ ...newSupplement, name: text })}
            />

            <TextInput
              style={styles.input}
              placeholder="Dosage (e.g., 500mg)"
              placeholderTextColor={theme.colors.textTertiary}
              value={newSupplement.dosage}
              onChangeText={(text) => setNewSupplement({ ...newSupplement, dosage: text })}
            />

            <Text style={styles.inputLabel}>Timing</Text>
            <View style={styles.timingButtons}>
              {['morning', 'pre_workout', 'post_workout', 'evening', 'before_bed'].map((timing) => (
                <TouchableOpacity
                  key={timing}
                  style={[
                    styles.timingButton,
                    newSupplement.timing === timing && styles.timingButtonActive,
                  ]}
                  onPress={() => setNewSupplement({ ...newSupplement, timing: timing as any })}
                >
                  <Text
                    style={[
                      styles.timingButtonText,
                      newSupplement.timing === timing && styles.timingButtonTextActive,
                    ]}
                  >
                    {timing.replace('_', ' ')}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={styles.input}
              placeholder="Purpose (optional)"
              placeholderTextColor={theme.colors.textTertiary}
              value={newSupplement.purpose}
              onChangeText={(text) => setNewSupplement({ ...newSupplement, purpose: text })}
            />

            <TextInput
              style={styles.input}
              placeholder="Monthly Cost (optional)"
              placeholderTextColor={theme.colors.textTertiary}
              keyboardType="numeric"
              value={newSupplement.cost?.toString()}
              onChangeText={(text) =>
                setNewSupplement({ ...newSupplement, cost: parseFloat(text) || 0 })
              }
            />

            <TouchableOpacity style={styles.saveButton} onPress={handleAddSupplement}>
              <Text style={styles.saveButtonText}>Add Supplement</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={showAnalysis} animationType="slide">
        <SafeAreaView style={styles.analysisContainer}>
          <View style={styles.analysisHeader}>
            <Text style={styles.analysisTitle}>Stack Analysis</Text>
            <TouchableOpacity onPress={() => setShowAnalysis(false)}>
              <X size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.analysisContent} showsVerticalScrollIndicator={false}>
            {analysis && (
              <>
                <View style={styles.ratingCard}>
                  <Text style={styles.ratingLabel}>Overall Rating</Text>
                  <Text style={styles.ratingValue}>{analysis.overallRating}/10</Text>
                </View>

                {analysis.synergies?.length > 0 && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>✅ Synergies</Text>
                    {analysis.synergies.map((syn: any, idx: number) => (
                      <View key={idx} style={styles.analysisItem}>
                        <Text style={styles.analysisItemTitle}>
                          {syn.supplements.join(' + ')}
                        </Text>
                        <Text style={styles.analysisItemText}>{syn.effect}</Text>
                      </View>
                    ))}
                  </View>
                )}

                {analysis.conflicts?.length > 0 && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>⚠️ Conflicts</Text>
                    {analysis.conflicts.map((conf: any, idx: number) => (
                      <View
                        key={idx}
                        style={[
                          styles.analysisItem,
                          styles.conflictItem,
                        ]}
                      >
                        <View style={styles.conflictHeader}>
                          <Text style={styles.analysisItemTitle}>
                            {conf.supplements.join(' + ')}
                          </Text>
                          <View
                            style={[
                              styles.severityBadge,
                              {
                                backgroundColor:
                                  conf.severity === 'severe'
                                    ? theme.colors.error
                                    : conf.severity === 'moderate'
                                    ? theme.colors.warning
                                    : theme.colors.info,
                              },
                            ]}
                          >
                            <Text style={styles.severityText}>{conf.severity}</Text>
                          </View>
                        </View>
                        <Text style={styles.analysisItemText}>{conf.issue}</Text>
                      </View>
                    ))}
                  </View>
                )}

                {analysis.recommendations?.length > 0 && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>💡 Recommendations</Text>
                    {analysis.recommendations.map((rec: string, idx: number) => (
                      <View key={idx} style={styles.recommendationItem}>
                        <Text style={styles.recommendationText}>• {rec}</Text>
                      </View>
                    ))}
                  </View>
                )}

                {analysis.costEffectiveness && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>💰 Cost Effectiveness</Text>
                    <Text style={styles.analysisItemText}>{analysis.costEffectiveness}</Text>
                  </View>
                )}
              </>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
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
  addButton: {
    padding: theme.spacing.xs,
  },
  content: {
    flex: 1,
    padding: theme.spacing.md,
  },
  summaryCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  summaryLabel: {
    flex: 1,
    fontSize: theme.fontSize.base,
    color: theme.colors.textSecondary,
  },
  summaryValue: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  analyzeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.accent,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  analyzeButtonText: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  sectionTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  emptyState: {
    alignItems: 'center',
    padding: theme.spacing.xxl,
  },
  emptyText: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.md,
  },
  emptySubtext: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textTertiary,
    marginTop: theme.spacing.xs,
  },
  supplementCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  supplementHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.sm,
  },
  supplementInfo: {
    flex: 1,
  },
  supplementName: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  supplementDosage: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.primary,
    fontWeight: theme.fontWeight.medium,
  },
  supplementDetails: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.xs,
  },
  supplementDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  supplementDetailText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    textTransform: 'capitalize',
  },
  supplementPurpose: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textTertiary,
    fontStyle: 'italic' as const,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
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
  input: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  inputLabel: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
  },
  timingButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  timingButton: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  timingButtonActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  timingButtonText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    textTransform: 'capitalize',
  },
  timingButtonTextActive: {
    color: theme.colors.text,
    fontWeight: theme.fontWeight.semibold,
  },
  saveButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
  },
  saveButtonText: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  analysisContainer: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  analysisHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  analysisTitle: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  analysisContent: {
    flex: 1,
    padding: theme.spacing.md,
  },
  ratingCard: {
    backgroundColor: theme.colors.accent,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  ratingLabel: {
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  ratingValue: {
    fontSize: 48,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  section: {
    marginBottom: theme.spacing.lg,
  },
  analysisItem: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  conflictItem: {
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.warning,
  },
  conflictHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  analysisItemTitle: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  analysisItemText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    lineHeight: 20,
  },
  severityBadge: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
  },
  severityText: {
    fontSize: theme.fontSize.xs,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    textTransform: 'uppercase',
  },
  recommendationItem: {
    paddingVertical: theme.spacing.xs,
  },
  recommendationText: {
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
    lineHeight: 22,
  },
});
