'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useForm, type FieldPath, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import type { Assessment, AssessmentAnswers } from '@fitness/types';
import { assessmentSubmitSchema } from '@fitness/validation';
import { ApiClientError, assessmentApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from './field';
import { ASSESSMENT_STEPS, formatOption } from './steps';

function displayValue(value: unknown): string {
  if (value === undefined || value === null || value === '') return '—';
  if (Array.isArray(value)) return value.map((v) => formatOption(String(v))).join(', ') || '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') return String(value);
  return formatOption(String(value));
}

function WizardForm({ assessment }: { assessment: Assessment }) {
  const steps = ASSESSMENT_STEPS;
  const [stepIndex, setStepIndex] = useState(0);
  const [submittedVersion, setSubmittedVersion] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<AssessmentAnswers>({
    defaultValues: assessment.answers ?? {},
    resolver: zodResolver(assessmentSubmitSchema) as unknown as Resolver<AssessmentAnswers>,
    mode: 'onTouched',
  });

  const saveMutation = useMutation({
    mutationFn: (answers: AssessmentAnswers) => assessmentApi.saveDraft(assessment.id, answers),
  });
  const submitMutation = useMutation({ mutationFn: () => assessmentApi.submit(assessment.id) });

  // Debounced autosave of the whole answers object (Packet 003 §12).
  const saveRef = useRef(saveMutation.mutate);
  saveRef.current = saveMutation.mutate;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const subscription = form.watch(() => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => saveRef.current(form.getValues()), 1000);
    });
    return () => {
      subscription.unsubscribe();
      if (timer.current) clearTimeout(timer.current);
    };
  }, [form]);

  const step = steps[stepIndex];
  const isReview = stepIndex === steps.length - 1;
  const progress = Math.round(((stepIndex + 1) / steps.length) * 100);

  if (!step) return null;

  async function goNext() {
    const names = step!.fields.map((f) => f.name as FieldPath<AssessmentAnswers>);
    const valid = await form.trigger(names);
    if (!valid) return;
    saveRef.current(form.getValues());
    setStepIndex((i) => Math.min(i + 1, steps.length - 1));
  }

  function goBack() {
    setStepIndex((i) => Math.max(i - 1, 0));
  }

  async function onSubmit() {
    setSubmitError(null);
    const valid = await form.trigger();
    if (!valid) {
      const errors = form.formState.errors as Record<string, unknown>;
      const firstErrorStep = steps.findIndex((s) => errors[s.section] !== undefined);
      if (firstErrorStep >= 0) setStepIndex(firstErrorStep);
      return;
    }
    try {
      await saveMutation.mutateAsync(form.getValues());
      const result = await submitMutation.mutateAsync();
      setSubmittedVersion(result.version);
    } catch (err) {
      setSubmitError(err instanceof ApiClientError ? err.message : 'Unable to submit assessment.');
    }
  }

  if (submittedVersion !== null) {
    return (
      <Card className="mx-auto max-w-xl">
        <CardHeader>
          <CardTitle>Assessment submitted</CardTitle>
          <CardDescription>
            Your fitness assessment has been saved (version {submittedVersion}). You can update it
            anytime.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline">
            <Link href="/assessment/history">View history</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mx-auto max-w-xl">
      <CardHeader>
        <div className="mb-2 h-2 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
          <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
        </div>
        <CardTitle>{step.title}</CardTitle>
        <CardDescription>
          Step {stepIndex + 1} of {steps.length}
          {step.description ? ` · ${step.description}` : ''}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {isReview ? (
          <div className="space-y-4">
            <dl className="space-y-3 text-sm">
              {steps
                .filter((s) => s.section !== 'review')
                .map((s) => (
                  <div key={s.section} className="rounded-md border p-3">
                    <p className="mb-1 font-medium">{s.title}</p>
                    {s.fields.map((f) => (
                      <div key={f.name} className="flex justify-between gap-4 py-0.5">
                        <dt className="text-muted-foreground">{f.label}</dt>
                        <dd className="text-right">
                          {displayValue(form.getValues(f.name as FieldPath<AssessmentAnswers>))}
                        </dd>
                      </div>
                    ))}
                  </div>
                ))}
            </dl>
            {step.fields.map((f) => (
              <Field key={f.name} control={form.control} def={f} />
            ))}
            {submitError ? (
              <p role="alert" className="text-sm text-destructive">
                {submitError}
              </p>
            ) : null}
          </div>
        ) : (
          <div className="space-y-4">
            {step.fields.map((f) => (
              <Field key={f.name} control={form.control} def={f} />
            ))}
          </div>
        )}

        <div className="flex items-center justify-between">
          <Button type="button" variant="outline" onClick={goBack} disabled={stepIndex === 0}>
            Back
          </Button>
          {isReview ? (
            <Button type="button" onClick={onSubmit} disabled={submitMutation.isPending}>
              {submitMutation.isPending ? 'Submitting…' : 'Submit'}
            </Button>
          ) : (
            <Button type="button" onClick={goNext}>
              Next
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

/** Loads (or creates) the caller's draft, then renders the wizard. */
export function AssessmentWizard() {
  const draft = useQuery({
    queryKey: ['assessment', 'draft'],
    queryFn: () => assessmentApi.startOrResume(),
    staleTime: Infinity,
    retry: false,
  });

  if (draft.isLoading) {
    return <p className="text-sm text-muted-foreground">Loading assessment…</p>;
  }
  if (draft.isError || !draft.data) {
    return <p className="text-sm text-destructive">Unable to load the assessment. Please retry.</p>;
  }
  return <WizardForm assessment={draft.data.assessment} />;
}
