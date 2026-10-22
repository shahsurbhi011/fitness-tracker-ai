-- Migration: 0004_seed_workout_reference
-- Packet: 004 — Workout Engine (Phase 1)
-- Seeds the v1 in-house Exercise Library catalog (PD-EL-01) and the base
-- Workout Templates (PD-WM-03) as REFERENCE DATA. Reference/lookup data lives
-- in a forward-only migration (not supabase/seed*) so it exists identically in
-- every environment, including production. Idempotent via `on conflict (slug)`.
--
-- Contraindication tags are CONSERVATIVE v1 defaults aligned with
-- FitnessProfile.contraindications ('condition:*' / 'injury:*'). ⚠ The concrete
-- condition/injury → exercise mappings require medical sign-off (Packet 004
-- §22.2); these values gate production, not the structural build.
--
-- References: implementation/packets/004_Workout_Engine.md v2.1.0 §15, §16.8, §17.1

-- ===========================================================================
-- 1. Exercise Library (v1 catalog — covers all 10 movement patterns × equipment)
-- ===========================================================================
insert into public.exercises
  (slug, name, movement_pattern, primary_muscles, secondary_muscles, mechanics, equipment, difficulty, is_unilateral, contraindication_tags)
values
  -- squat
  ('bodyweight-squat', 'Bodyweight Squat', 'squat', '{quads,glutes}', '{hamstrings,core}', 'compound', '{}', 'beginner', false, '{injury:knee}'),
  ('goblet-squat', 'Goblet Squat', 'squat', '{quads,glutes}', '{hamstrings,core}', 'compound', '{dumbbells}', 'beginner', false, '{injury:knee}'),
  ('barbell-back-squat', 'Barbell Back Squat', 'squat', '{quads,glutes}', '{hamstrings,core}', 'compound', '{barbell}', 'intermediate', false, '{injury:knee,injury:back,condition:back_pain}'),
  ('leg-press', 'Leg Press', 'squat', '{quads,glutes}', '{hamstrings}', 'compound', '{full_gym}', 'beginner', false, '{injury:knee}'),
  ('wall-sit', 'Wall Sit', 'squat', '{quads}', '{glutes}', 'isolation', '{}', 'beginner', false, '{injury:knee}'),
  -- hinge
  ('glute-bridge', 'Glute Bridge', 'hinge', '{glutes,hamstrings}', '{core}', 'compound', '{}', 'beginner', false, '{}'),
  ('dumbbell-romanian-deadlift', 'Dumbbell Romanian Deadlift', 'hinge', '{hamstrings,glutes}', '{back}', 'compound', '{dumbbells}', 'beginner', false, '{injury:back,condition:back_pain}'),
  ('barbell-deadlift', 'Barbell Deadlift', 'hinge', '{hamstrings,glutes,back}', '{core}', 'compound', '{barbell}', 'advanced', false, '{injury:back,condition:back_pain,condition:hypertension,condition:heart_disease}'),
  ('barbell-romanian-deadlift', 'Barbell Romanian Deadlift', 'hinge', '{hamstrings,glutes}', '{back}', 'compound', '{barbell}', 'intermediate', false, '{injury:back,condition:back_pain}'),
  ('kettlebell-swing', 'Kettlebell Swing', 'hinge', '{glutes,hamstrings}', '{back,core}', 'compound', '{kettlebell}', 'intermediate', false, '{injury:back,condition:back_pain,condition:hypertension}'),
  ('barbell-hip-thrust', 'Barbell Hip Thrust', 'hinge', '{glutes}', '{hamstrings}', 'compound', '{barbell,bench}', 'intermediate', false, '{}'),
  ('back-extension', 'Back Extension', 'hinge', '{hamstrings,glutes}', '{back}', 'isolation', '{full_gym}', 'beginner', false, '{injury:back,condition:back_pain}'),
  -- lunge
  ('bodyweight-lunge', 'Bodyweight Lunge', 'lunge', '{quads,glutes}', '{hamstrings}', 'compound', '{}', 'beginner', true, '{injury:knee}'),
  ('dumbbell-walking-lunge', 'Dumbbell Walking Lunge', 'lunge', '{quads,glutes}', '{hamstrings}', 'compound', '{dumbbells}', 'intermediate', true, '{injury:knee}'),
  ('reverse-lunge', 'Reverse Lunge', 'lunge', '{quads,glutes}', '{hamstrings}', 'compound', '{}', 'beginner', true, '{injury:knee}'),
  ('bulgarian-split-squat', 'Bulgarian Split Squat', 'lunge', '{quads,glutes}', '{hamstrings}', 'compound', '{dumbbells,bench}', 'intermediate', true, '{injury:knee}'),
  ('dumbbell-step-up', 'Dumbbell Step-Up', 'lunge', '{quads,glutes}', '{hamstrings}', 'compound', '{dumbbells,bench}', 'beginner', true, '{injury:knee}'),
  -- horizontal_push
  ('push-up', 'Push-Up', 'horizontal_push', '{chest}', '{triceps,shoulders}', 'compound', '{}', 'beginner', false, '{injury:wrist}'),
  ('dumbbell-bench-press', 'Dumbbell Bench Press', 'horizontal_push', '{chest}', '{triceps,shoulders}', 'compound', '{dumbbells,bench}', 'beginner', false, '{injury:shoulder}'),
  ('barbell-bench-press', 'Barbell Bench Press', 'horizontal_push', '{chest}', '{triceps,shoulders}', 'compound', '{barbell,bench}', 'intermediate', false, '{injury:shoulder}'),
  ('incline-dumbbell-press', 'Incline Dumbbell Press', 'horizontal_push', '{chest,shoulders}', '{triceps}', 'compound', '{dumbbells,bench}', 'intermediate', false, '{injury:shoulder}'),
  ('machine-chest-press', 'Machine Chest Press', 'horizontal_push', '{chest}', '{triceps,shoulders}', 'compound', '{full_gym}', 'beginner', false, '{injury:shoulder}'),
  ('dumbbell-chest-fly', 'Dumbbell Chest Fly', 'horizontal_push', '{chest}', '{}', 'isolation', '{dumbbells,bench}', 'beginner', false, '{injury:shoulder}'),
  -- vertical_push
  ('pike-push-up', 'Pike Push-Up', 'vertical_push', '{shoulders}', '{triceps}', 'compound', '{}', 'intermediate', false, '{injury:shoulder,injury:wrist}'),
  ('dumbbell-shoulder-press', 'Dumbbell Shoulder Press', 'vertical_push', '{shoulders}', '{triceps}', 'compound', '{dumbbells}', 'beginner', false, '{injury:shoulder}'),
  ('barbell-overhead-press', 'Barbell Overhead Press', 'vertical_push', '{shoulders}', '{triceps,core}', 'compound', '{barbell}', 'intermediate', false, '{injury:shoulder,condition:hypertension,condition:heart_disease}'),
  ('machine-shoulder-press', 'Machine Shoulder Press', 'vertical_push', '{shoulders}', '{triceps}', 'compound', '{full_gym}', 'beginner', false, '{injury:shoulder}'),
  -- horizontal_pull
  ('inverted-row', 'Inverted Row', 'horizontal_pull', '{back}', '{biceps,shoulders}', 'compound', '{pull_up_bar}', 'beginner', false, '{}'),
  ('one-arm-dumbbell-row', 'One-Arm Dumbbell Row', 'horizontal_pull', '{back}', '{biceps}', 'compound', '{dumbbells,bench}', 'beginner', true, '{}'),
  ('barbell-bent-over-row', 'Barbell Bent-Over Row', 'horizontal_pull', '{back}', '{biceps}', 'compound', '{barbell}', 'intermediate', false, '{injury:back,condition:back_pain}'),
  ('seated-cable-row', 'Seated Cable Row', 'horizontal_pull', '{back}', '{biceps}', 'compound', '{full_gym}', 'beginner', false, '{}'),
  ('chest-supported-dumbbell-row', 'Chest-Supported Dumbbell Row', 'horizontal_pull', '{back}', '{biceps}', 'compound', '{dumbbells,bench}', 'beginner', false, '{}'),
  ('resistance-band-row', 'Resistance Band Row', 'horizontal_pull', '{back}', '{biceps}', 'compound', '{resistance_bands}', 'beginner', false, '{}'),
  ('dumbbell-biceps-curl', 'Dumbbell Biceps Curl', 'horizontal_pull', '{biceps}', '{}', 'isolation', '{dumbbells}', 'beginner', false, '{}'),
  -- vertical_pull
  ('pull-up', 'Pull-Up', 'vertical_pull', '{back}', '{biceps}', 'compound', '{pull_up_bar}', 'advanced', false, '{injury:shoulder}'),
  ('chin-up', 'Chin-Up', 'vertical_pull', '{back,biceps}', '{}', 'compound', '{pull_up_bar}', 'intermediate', false, '{injury:shoulder}'),
  ('lat-pulldown', 'Lat Pulldown', 'vertical_pull', '{back}', '{biceps}', 'compound', '{full_gym}', 'beginner', false, '{}'),
  ('resistance-band-pulldown', 'Resistance Band Pulldown', 'vertical_pull', '{back}', '{biceps}', 'compound', '{resistance_bands}', 'beginner', false, '{}'),
  -- carry
  ('farmers-carry', 'Farmer''s Carry', 'carry', '{core,back}', '{shoulders}', 'compound', '{dumbbells}', 'beginner', false, '{}'),
  ('suitcase-carry', 'Suitcase Carry', 'carry', '{core}', '{back,shoulders}', 'compound', '{dumbbells}', 'beginner', true, '{}'),
  -- core
  ('plank', 'Plank', 'core', '{core}', '{}', 'isolation', '{}', 'beginner', false, '{}'),
  ('dead-bug', 'Dead Bug', 'core', '{core}', '{}', 'isolation', '{}', 'beginner', false, '{}'),
  ('hanging-leg-raise', 'Hanging Leg Raise', 'core', '{core}', '{}', 'isolation', '{pull_up_bar}', 'intermediate', false, '{injury:shoulder}'),
  ('cable-crunch', 'Cable Crunch', 'core', '{core}', '{}', 'isolation', '{full_gym}', 'beginner', false, '{injury:back,condition:back_pain}'),
  ('russian-twist', 'Russian Twist', 'core', '{core}', '{}', 'isolation', '{}', 'beginner', false, '{injury:back,condition:back_pain}'),
  -- accessory isolation (arms/shoulders) mapped to the nearest push/pull pattern
  ('dumbbell-triceps-extension', 'Dumbbell Triceps Extension', 'horizontal_push', '{triceps}', '{}', 'isolation', '{dumbbells}', 'beginner', false, '{injury:shoulder,injury:wrist}'),
  ('cable-triceps-pushdown', 'Cable Triceps Pushdown', 'horizontal_push', '{triceps}', '{}', 'isolation', '{full_gym}', 'beginner', false, '{}'),
  ('dumbbell-lateral-raise', 'Dumbbell Lateral Raise', 'vertical_push', '{shoulders}', '{}', 'isolation', '{dumbbells}', 'beginner', false, '{injury:shoulder}'),
  -- cardio
  ('brisk-walk', 'Brisk Walk', 'cardio', '{full_body}', '{}', 'compound', '{}', 'beginner', false, '{}'),
  ('stationary-bike', 'Stationary Bike', 'cardio', '{full_body}', '{quads}', 'compound', '{cardio_machine}', 'beginner', false, '{}'),
  ('treadmill-run', 'Treadmill Run', 'cardio', '{full_body}', '{}', 'compound', '{cardio_machine}', 'beginner', false, '{injury:knee,injury:ankle}'),
  ('jumping-jacks', 'Jumping Jacks', 'cardio', '{full_body}', '{}', 'compound', '{}', 'beginner', false, '{injury:knee,injury:ankle,condition:heart_disease}'),
  ('mountain-climber', 'Mountain Climber', 'cardio', '{full_body}', '{core}', 'compound', '{}', 'beginner', false, '{injury:wrist}'),
  ('high-knees', 'High Knees', 'cardio', '{full_body}', '{}', 'compound', '{}', 'beginner', false, '{injury:knee,injury:ankle}'),
  ('burpee', 'Burpee', 'cardio', '{full_body}', '{core}', 'compound', '{}', 'intermediate', false, '{injury:knee,injury:back,condition:back_pain,condition:heart_disease,condition:hypertension}')
on conflict (slug) do nothing;

-- ===========================================================================
-- 2. Base Workout Templates (v1). Slot setCount is a BASE value resolved by the
--    Phase 2 VolumeEngine. Hybrid frequency arrangements are added by later
--    templates / the SplitSelectionEngine (Phase 2).
-- ===========================================================================
insert into public.workout_templates (slug, name, split_type, days_per_week, definition)
values
  ('full-body-3day', 'Full Body — 3 Day', 'full_body', 3, $json${
    "days": [
      { "dayIndex": 0, "label": "Full Body A", "slots": [
        { "movementPattern": "squat", "targetMuscles": ["quads","glutes"], "role": "primary", "setCount": 3 },
        { "movementPattern": "hinge", "targetMuscles": ["hamstrings","glutes"], "role": "primary", "setCount": 3 },
        { "movementPattern": "horizontal_push", "targetMuscles": ["chest"], "role": "primary", "setCount": 3 },
        { "movementPattern": "horizontal_pull", "targetMuscles": ["back"], "role": "primary", "setCount": 3 },
        { "movementPattern": "vertical_push", "targetMuscles": ["shoulders"], "role": "accessory", "setCount": 2 },
        { "movementPattern": "core", "targetMuscles": ["core"], "role": "accessory", "setCount": 2 }
      ] },
      { "dayIndex": 1, "label": "Full Body B", "slots": [
        { "movementPattern": "squat", "targetMuscles": ["quads","glutes"], "role": "primary", "setCount": 3 },
        { "movementPattern": "hinge", "targetMuscles": ["hamstrings","glutes"], "role": "primary", "setCount": 3 },
        { "movementPattern": "vertical_push", "targetMuscles": ["shoulders"], "role": "primary", "setCount": 3 },
        { "movementPattern": "vertical_pull", "targetMuscles": ["back"], "role": "primary", "setCount": 3 },
        { "movementPattern": "lunge", "targetMuscles": ["quads","glutes"], "role": "accessory", "setCount": 2 },
        { "movementPattern": "core", "targetMuscles": ["core"], "role": "accessory", "setCount": 2 }
      ] },
      { "dayIndex": 2, "label": "Full Body C", "slots": [
        { "movementPattern": "squat", "targetMuscles": ["quads","glutes"], "role": "primary", "setCount": 3 },
        { "movementPattern": "hinge", "targetMuscles": ["hamstrings","glutes"], "role": "primary", "setCount": 3 },
        { "movementPattern": "horizontal_push", "targetMuscles": ["chest"], "role": "primary", "setCount": 3 },
        { "movementPattern": "vertical_pull", "targetMuscles": ["back"], "role": "primary", "setCount": 3 },
        { "movementPattern": "horizontal_pull", "targetMuscles": ["biceps"], "role": "accessory", "setCount": 2 },
        { "movementPattern": "core", "targetMuscles": ["core"], "role": "accessory", "setCount": 2 }
      ] }
    ]
  }$json$::jsonb),
  ('upper-lower-4day', 'Upper / Lower — 4 Day', 'upper_lower', 4, $json${
    "days": [
      { "dayIndex": 0, "label": "Upper A", "slots": [
        { "movementPattern": "horizontal_push", "targetMuscles": ["chest"], "role": "primary", "setCount": 4 },
        { "movementPattern": "vertical_pull", "targetMuscles": ["back"], "role": "primary", "setCount": 4 },
        { "movementPattern": "vertical_push", "targetMuscles": ["shoulders"], "role": "accessory", "setCount": 3 },
        { "movementPattern": "horizontal_pull", "targetMuscles": ["back"], "role": "accessory", "setCount": 3 },
        { "movementPattern": "horizontal_pull", "targetMuscles": ["biceps"], "role": "accessory", "setCount": 2 },
        { "movementPattern": "horizontal_push", "targetMuscles": ["triceps"], "role": "accessory", "setCount": 2 }
      ] },
      { "dayIndex": 1, "label": "Lower A", "slots": [
        { "movementPattern": "squat", "targetMuscles": ["quads","glutes"], "role": "primary", "setCount": 4 },
        { "movementPattern": "hinge", "targetMuscles": ["hamstrings","glutes"], "role": "primary", "setCount": 4 },
        { "movementPattern": "lunge", "targetMuscles": ["quads","glutes"], "role": "accessory", "setCount": 3 },
        { "movementPattern": "core", "targetMuscles": ["core"], "role": "accessory", "setCount": 3 }
      ] },
      { "dayIndex": 2, "label": "Upper B", "slots": [
        { "movementPattern": "horizontal_push", "targetMuscles": ["chest"], "role": "primary", "setCount": 4 },
        { "movementPattern": "horizontal_pull", "targetMuscles": ["back"], "role": "primary", "setCount": 4 },
        { "movementPattern": "vertical_push", "targetMuscles": ["shoulders"], "role": "accessory", "setCount": 3 },
        { "movementPattern": "vertical_pull", "targetMuscles": ["back"], "role": "accessory", "setCount": 3 },
        { "movementPattern": "horizontal_pull", "targetMuscles": ["biceps"], "role": "accessory", "setCount": 2 },
        { "movementPattern": "horizontal_push", "targetMuscles": ["triceps"], "role": "accessory", "setCount": 2 }
      ] },
      { "dayIndex": 3, "label": "Lower B", "slots": [
        { "movementPattern": "hinge", "targetMuscles": ["hamstrings","glutes"], "role": "primary", "setCount": 4 },
        { "movementPattern": "squat", "targetMuscles": ["quads","glutes"], "role": "primary", "setCount": 4 },
        { "movementPattern": "lunge", "targetMuscles": ["quads","glutes"], "role": "accessory", "setCount": 3 },
        { "movementPattern": "core", "targetMuscles": ["core"], "role": "accessory", "setCount": 3 }
      ] }
    ]
  }$json$::jsonb),
  ('push-pull-legs-6day', 'Push / Pull / Legs — 6 Day', 'push_pull_legs', 6, $json${
    "days": [
      { "dayIndex": 0, "label": "Push A", "slots": [
        { "movementPattern": "horizontal_push", "targetMuscles": ["chest"], "role": "primary", "setCount": 4 },
        { "movementPattern": "vertical_push", "targetMuscles": ["shoulders"], "role": "primary", "setCount": 3 },
        { "movementPattern": "horizontal_push", "targetMuscles": ["triceps"], "role": "accessory", "setCount": 3 }
      ] },
      { "dayIndex": 1, "label": "Pull A", "slots": [
        { "movementPattern": "vertical_pull", "targetMuscles": ["back"], "role": "primary", "setCount": 4 },
        { "movementPattern": "horizontal_pull", "targetMuscles": ["back"], "role": "primary", "setCount": 3 },
        { "movementPattern": "horizontal_pull", "targetMuscles": ["biceps"], "role": "accessory", "setCount": 3 }
      ] },
      { "dayIndex": 2, "label": "Legs A", "slots": [
        { "movementPattern": "squat", "targetMuscles": ["quads","glutes"], "role": "primary", "setCount": 4 },
        { "movementPattern": "hinge", "targetMuscles": ["hamstrings","glutes"], "role": "primary", "setCount": 4 },
        { "movementPattern": "lunge", "targetMuscles": ["quads","glutes"], "role": "accessory", "setCount": 3 },
        { "movementPattern": "core", "targetMuscles": ["core"], "role": "accessory", "setCount": 3 }
      ] },
      { "dayIndex": 3, "label": "Push B", "slots": [
        { "movementPattern": "horizontal_push", "targetMuscles": ["chest"], "role": "primary", "setCount": 4 },
        { "movementPattern": "vertical_push", "targetMuscles": ["shoulders"], "role": "primary", "setCount": 3 },
        { "movementPattern": "horizontal_push", "targetMuscles": ["triceps"], "role": "accessory", "setCount": 3 }
      ] },
      { "dayIndex": 4, "label": "Pull B", "slots": [
        { "movementPattern": "vertical_pull", "targetMuscles": ["back"], "role": "primary", "setCount": 4 },
        { "movementPattern": "horizontal_pull", "targetMuscles": ["back"], "role": "primary", "setCount": 3 },
        { "movementPattern": "horizontal_pull", "targetMuscles": ["biceps"], "role": "accessory", "setCount": 3 }
      ] },
      { "dayIndex": 5, "label": "Legs B", "slots": [
        { "movementPattern": "hinge", "targetMuscles": ["hamstrings","glutes"], "role": "primary", "setCount": 4 },
        { "movementPattern": "squat", "targetMuscles": ["quads","glutes"], "role": "primary", "setCount": 4 },
        { "movementPattern": "lunge", "targetMuscles": ["quads","glutes"], "role": "accessory", "setCount": 3 },
        { "movementPattern": "core", "targetMuscles": ["core"], "role": "accessory", "setCount": 3 }
      ] }
    ]
  }$json$::jsonb)
on conflict (slug) do nothing;
