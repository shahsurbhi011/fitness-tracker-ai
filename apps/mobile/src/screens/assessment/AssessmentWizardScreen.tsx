import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery } from '@tanstack/react-query';
import type { Assessment, AssessmentAnswers } from '@fitness/types';
import { assessmentSubmitSchema } from '@fitness/validation';
import { colors, radius, spacing } from '@fitness/theme';
import { ApiClientError, assessmentApi } from '../../lib/assessment-api';
import { Field } from './fields';
import { ASSESSMENT_STEPS, type FieldDef, formatOption } from './steps';

type Answers = Record<string, Record<string, unknown> | undefined>;

function readField(answers: AssessmentAnswers, path: string): unknown {
  const [section, field] = path.split('.');
  return (answers as Answers)[section]?.[field];
}

function writeField(answers: AssessmentAnswers, path: string, value: unknown): AssessmentAnswers {
  const [section, field] = path.split('.');
  const current = (answers as Answers)[section] ?? {};
  return { ...answers, [section]: { ...current, [field]: value } } as AssessmentAnswers;
}

function displayValue(value: unknown): string {
  if (value === undefined || value === null || value === '') return '—';
  if (Array.isArray(value)) return value.map((v) => formatOption(String(v))).join(', ') || '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') return String(value);
  return formatOption(String(value));
}

function fieldSatisfied(answers: AssessmentAnswers, def: FieldDef): boolean {
  const value = readField(answers, def.name);
  if (def.mustBeTrue) return value === true;
  if (value === undefined || value === null || value === '') return false;
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

function WizardForm({ assessment, onExit }: { assessment: Assessment; onExit: () => void }) {
  const steps = ASSESSMENT_STEPS;
  const [answers, setAnswers] = useState<AssessmentAnswers>(assessment.answers ?? {});
  const [stepIndex, setStepIndex] = useState(0);
  const [showErrors, setShowErrors] = useState(false);
  const [submittedVersion, setSubmittedVersion] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const saveMutation = useMutation({
    mutationFn: (next: AssessmentAnswers) => assessmentApi.saveDraft(assessment.id, next),
  });
  const submitMutation = useMutation({ mutationFn: () => assessmentApi.submit(assessment.id) });

  // Debounced autosave (skip the initial seed).
  const saveRef = useRef(saveMutation.mutate);
  saveRef.current = saveMutation.mutate;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seeded = useRef(false);
  useEffect(() => {
    if (!seeded.current) {
      seeded.current = true;
      return;
    }
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => saveRef.current(answers), 1000);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [answers]);

  const step = steps[stepIndex];
  if (!step) return null;
  const isReview = stepIndex === steps.length - 1;
  const progress = Math.round(((stepIndex + 1) / steps.length) * 100);

  const setField = (name: string, value: unknown) =>
    setAnswers((prev) => writeField(prev, name, value));

  function goNext() {
    const complete = step!.fields
      .filter((f) => f.required)
      .every((f) => fieldSatisfied(answers, f));
    if (!complete) {
      setShowErrors(true);
      return;
    }
    setShowErrors(false);
    saveRef.current(answers);
    setStepIndex((i) => Math.min(i + 1, steps.length - 1));
  }

  function goBack() {
    setShowErrors(false);
    setStepIndex((i) => Math.max(i - 1, 0));
  }

  async function onSubmit() {
    setSubmitError(null);
    const result = assessmentSubmitSchema.safeParse(answers);
    if (!result.success) {
      const first = result.error.issues[0];
      const section = first?.path[0];
      const target = steps.findIndex((s) => s.section === section);
      if (target >= 0) setStepIndex(target);
      setShowErrors(true);
      setSubmitError(
        first ? `${first.path.join('.')}: ${first.message}` : 'Assessment is incomplete.',
      );
      return;
    }
    try {
      await saveMutation.mutateAsync(answers);
      const submitted = await submitMutation.mutateAsync();
      setSubmittedVersion(submitted.version);
    } catch (err) {
      setSubmitError(err instanceof ApiClientError ? err.message : 'Unable to submit assessment.');
    }
  }

  if (submittedVersion !== null) {
    return (
      <View style={styles.centered}>
        <Text style={styles.title}>Assessment submitted</Text>
        <Text style={styles.subtitle}>Saved as version {submittedVersion}.</Text>
        <Pressable style={styles.primaryButton} onPress={onExit}>
          <Text style={styles.primaryButtonText}>Done</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Pressable onPress={onExit} accessibilityRole="button">
        <Text style={styles.link}>‹ Back to home</Text>
      </Pressable>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress}%` }]} />
      </View>
      <Text style={styles.subtitle}>
        Step {stepIndex + 1} of {steps.length}
      </Text>
      <Text style={styles.title}>{step.title}</Text>

      {isReview ? (
        <View style={styles.summary}>
          {steps
            .filter((s) => s.section !== 'review')
            .map((s) => (
              <View key={s.section} style={styles.summaryCard}>
                <Text style={styles.summaryHeading}>{s.title}</Text>
                {s.fields.map((f) => (
                  <View key={f.name} style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>{f.label}</Text>
                    <Text style={styles.summaryValue}>
                      {displayValue(readField(answers, f.name))}
                    </Text>
                  </View>
                ))}
              </View>
            ))}
          {step.fields.map((f) => (
            <Field
              key={f.name}
              def={f}
              value={readField(answers, f.name)}
              onChange={(v) => setField(f.name, v)}
              error={
                showErrors && f.required && !fieldSatisfied(answers, f) ? 'Required' : undefined
              }
            />
          ))}
          {submitError ? <Text style={styles.error}>{submitError}</Text> : null}
        </View>
      ) : (
        step.fields.map((f) => (
          <Field
            key={f.name}
            def={f}
            value={readField(answers, f.name)}
            onChange={(v) => setField(f.name, v)}
            error={showErrors && f.required && !fieldSatisfied(answers, f) ? 'Required' : undefined}
          />
        ))
      )}

      <View style={styles.nav}>
        <Pressable
          style={[styles.secondaryButton, stepIndex === 0 && styles.disabled]}
          onPress={goBack}
          disabled={stepIndex === 0}
        >
          <Text style={styles.secondaryButtonText}>Back</Text>
        </Pressable>
        {isReview ? (
          <Pressable
            style={[styles.primaryButton, submitMutation.isPending && styles.disabled]}
            onPress={onSubmit}
            disabled={submitMutation.isPending}
          >
            <Text style={styles.primaryButtonText}>
              {submitMutation.isPending ? 'Submitting…' : 'Submit'}
            </Text>
          </Pressable>
        ) : (
          <Pressable style={styles.primaryButton} onPress={goNext}>
            <Text style={styles.primaryButtonText}>Next</Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}

export function AssessmentWizardScreen({ onExit }: { onExit: () => void }) {
  const draft = useQuery({
    queryKey: ['assessment', 'draft'],
    queryFn: () => assessmentApi.startOrResume(),
    staleTime: Infinity,
    retry: false,
  });

  if (draft.isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.foreground} />
        <Text style={styles.subtitle}>Loading assessment…</Text>
      </View>
    );
  }
  if (draft.isError || !draft.data) {
    return (
      <View style={styles.centered}>
        <Text style={styles.error}>Unable to load the assessment.</Text>
        <Pressable style={styles.secondaryButton} onPress={onExit}>
          <Text style={styles.secondaryButtonText}>Back</Text>
        </Pressable>
      </View>
    );
  }
  return <WizardForm assessment={draft.data.assessment} onExit={onExit} />;
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.sm, backgroundColor: colors.background },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.background,
  },
  title: { fontSize: 22, fontWeight: '600', color: colors.foreground, marginBottom: spacing.sm },
  subtitle: { fontSize: 14, color: colors.muted },
  link: { color: colors.muted, fontSize: 14, marginBottom: spacing.sm },
  progressTrack: {
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: colors.foreground },
  summary: { gap: spacing.md },
  summaryCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  summaryHeading: { fontWeight: '600', color: colors.foreground, marginBottom: spacing.xs },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: 2,
  },
  summaryLabel: { color: colors.muted, fontSize: 13, flexShrink: 1 },
  summaryValue: { color: colors.foreground, fontSize: 13, textAlign: 'right', flexShrink: 1 },
  nav: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.lg },
  primaryButton: {
    backgroundColor: colors.foreground,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
  },
  primaryButtonText: { color: colors.background, fontWeight: '600', fontSize: 15 },
  secondaryButton: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
  },
  secondaryButtonText: { color: colors.foreground, fontWeight: '600', fontSize: 15 },
  disabled: { opacity: 0.5 },
  error: { color: '#dc2626', fontSize: 13 },
});
