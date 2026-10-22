# Packet 004 (Workout Engine) — Product Decisions Review

> **Status:** Open — requires product sign-off before the Packet 004 specification is written.
> **Date:** 2026-07-01
> **Purpose:** Enumerate every product decision needed to make the Workout Engine implementation-ready. No business behavior is invented here; where no basis exists in current documentation, the item is marked **Requires Product Decision**.
> **Scope note (Web-First):** Packet 004 implementation will be web-only per `docs/project-history/IMPLEMENTATION_STRATEGY_UPDATE_001.md`; the domain contracts are defined for both platforms.

## How to read this document

Each decision lists: Topic · Background · Why required · Options · Advantages · Disadvantages · Recommendation · Future packet impact · Reversible · **Timing**.

**Timing legend:**

- **BLOCKING** — must be finalized before the Packet 004 spec/implementation.
- **POSTPONABLE** — can be deferred (safe default proposed) without blocking an MVP engine.

## Cross-cutting finding (read first)

Per your recommendation #1, the Workout Engine consumes **only** the `FitnessProfile` contract (Packet 003 `@fitness/types`). That contract currently contains: `age, biologicalSex, heightCm, weightKg, bmi/bmiCategory, bmr, tdee, activityLevel/activityMultiplier, primaryGoal, secondaryGoals, experienceLevel, trainingFrequencyPerWeek, trainingLocation, availableEquipment, dietaryPattern, allergies, requiresMedicalClearance, contraindications, recommendedIntensity, units`.

It does **not** include several inputs a workout engine would naturally use: `preferredWorkoutDays`, `preferredWorkoutTime`, `preferredWorkoutDurationMin`, `sleepHoursPerNight`, `stressLevel`, `injuries` (raw), or any strength baseline (e.g., 1RM). Decisions that depend on those inputs therefore force a choice: **extend the `FitnessProfile` contract (a Packet 003 change) or scope those features out of Packet 004.** This is captured explicitly as **PD-PZ-01** and referenced throughout.

---

# 1. Exercise Library

### PD-EL-01 — Exercise catalog source

- **Topic:** Where the exercise data comes from.
- **Background:** `04_Database_Architecture.md` lists an `exercises` reference table but defines no content or source; no exercise data exists in the repo.
- **Why required:** Deterministic generation must select from a known catalog; nothing can be generated without it.
- **Options:** (A) Hand-authored in-house seed (small, e.g. 50–150 exercises); (B) Open dataset (e.g. Free-Exercise-DB / wger, permissive licenses); (C) Licensed commercial dataset.
- **Advantages:** A: full control, no licensing, tailored tags; B: fast breadth, community-maintained; C: rich media/metadata.
- **Disadvantages:** A: authoring effort, limited breadth; B: quality/licensing verification, mapping to our taxonomy; C: cost, licensing constraints.
- **Recommendation:** **A for MVP** — a curated in-house seed covering the movement patterns and our equipment enum, expandable later; optionally import from B once licensing is verified.
- **Future packet impact:** Feeds Nutrition (none), AI Coach (007 uses catalog for suggestions), Progress Analytics (008 references exercises).
- **Reversible:** Yes (catalog can grow/switch; plan snapshots pin exercise references).
- **Timing:** **BLOCKING.**

### PD-EL-02 — Exercise data model

- **Topic:** Fields stored per exercise.
- **Background:** No schema defined beyond the table name.
- **Why required:** Selection, filtering, safety tagging, and display all depend on the fields.
- **Options:** (A) Minimal (id, name, primary muscle, equipment, movement pattern, difficulty); (B) Extended (+ secondary muscles, mechanics compound/isolation, unilateral, tempo, instructions, media, contraindication tags).
- **Advantages:** A: simpler, faster; B: enables better selection/safety/UX.
- **Disadvantages:** A: limits selection quality/safety; B: more authoring.
- **Recommendation:** **B (pragmatic subset)** — include muscle groups, equipment, movement pattern, mechanics, difficulty, and **contraindication tags** (needed for safety, PD-MS-01); defer media to PD-EL-05.
- **Future packet impact:** 007/008 rely on these fields for reasoning/analytics.
- **Reversible:** Partially (additive fields easy; removing/renaming is a migration).
- **Timing:** **BLOCKING.**

### PD-EL-03 — Taxonomy (muscle groups & movement patterns)

- **Topic:** Canonical muscle-group and movement-pattern vocabularies.
- **Background:** None defined; needed for balanced selection and volume-per-muscle targets.
- **Why required:** Volume targets (PD-VOL-01) and selection (PD-WM-03) are expressed per muscle group / pattern.
- **Options:** (A) Coarse (push/pull/legs/core); (B) Muscle-group level (chest/back/quads/…); (C) Both (pattern + muscle tags).
- **Advantages:** C: supports both split logic and volume balancing.
- **Disadvantages:** C: slightly more tagging.
- **Recommendation:** **C** — tag exercises with both movement pattern and primary/secondary muscle groups; publish the enums in `@fitness/config`.
- **Future packet impact:** 008 analytics group by muscle/pattern; 007 reasons over them.
- **Reversible:** Partially (enum changes ripple into tags).
- **Timing:** **BLOCKING.**

### PD-EL-04 — Contraindication / injury tagging

- **Topic:** Which exercises are unsafe for which conditions/injuries.
- **Background:** `FitnessProfile.contraindications` exists (derived from conditions/injuries), but no exercise-level mapping exists.
- **Why required:** Safety exclusion (PD-MS-01) needs per-exercise tags to filter.
- **Options:** (A) Tag exercises with contraindication keys matching the profile's contraindication vocabulary; (B) Rule table mapping condition/injury → excluded movement patterns; (C) Both.
- **Advantages:** C: precise (exercise-level) + general (pattern-level fallback).
- **Disadvantages:** Requires clinical judgment on mappings (see PD-MS-03).
- **Recommendation:** **C**, but the actual clinical mappings are **Requires Product Decision** (medical input) — see PD-MS-01/03.
- **Future packet impact:** 007 must respect the same tags.
- **Reversible:** Yes (tags/rules updatable).
- **Timing:** **BLOCKING** (structure) / mappings **Requires Product Decision**.

### PD-EL-05 — Exercise media (images/video)

- **Topic:** Whether to include demonstration media.
- **Background:** Not specified; Design System has no exercise UI.
- **Why required:** UX quality, not engine correctness.
- **Options:** (A) None (text instructions only); (B) Images; (C) Video.
- **Advantages:** A: no storage/licensing; C: best UX.
- **Disadvantages:** B/C: storage, licensing, sourcing.
- **Recommendation:** **A for MVP**, revisit in a UI polish pass.
- **Future packet impact:** None structural.
- **Reversible:** Yes.
- **Timing:** **POSTPONABLE.**

---

# 2. Workout Methodology

### PD-WM-01 — Training split by frequency

- **Topic:** How `trainingFrequencyPerWeek` maps to a split.
- **Background:** Profile provides frequency (0–14) and experience; no split policy defined.
- **Why required:** Determines session structure per week.
- **Options:** (A) Fixed table (2→full-body, 3→full-body, 4→upper/lower, 5–6→push/pull/legs); (B) Experience-adjusted table; (C) Configurable templates (PD-WM maps to templates).
- **Advantages:** A: simple/deterministic; B: better fit; C: flexible/extensible.
- **Disadvantages:** A: less tailored; C: more upfront modeling.
- **Recommendation:** **B** — a frequency × experience → split table (the exact table is **Requires Product Decision**; I can propose a standard one for approval).
- **Future packet impact:** 007 may override with AI; 008 adherence per split.
- **Reversible:** Yes (versioned plans pin their split).
- **Timing:** **BLOCKING.**

### PD-WM-02 — Set/rep/rest schemes per goal

- **Topic:** Prescription parameters per `primaryGoal`.
- **Background:** Standard training science exists, but the product's chosen numbers are not documented.
- **Why required:** Core of a deterministic plan (sets, reps, rest, tempo).
- **Options:** (A) Goal-based table (strength: low reps/high rest; hypertrophy: moderate; endurance: high reps/low rest; general/maintain: balanced); (B) Goal × experience matrix.
- **Advantages:** B: more appropriate for beginners vs advanced.
- **Disadvantages:** B: larger table to define/validate.
- **Recommendation:** **B** — the specific values are **Requires Product Decision** (I can propose an evidence-informed default table for sign-off).
- **Future packet impact:** 007 tunes; 008 measures against prescribed.
- **Reversible:** Yes (versioned).
- **Timing:** **BLOCKING.**

### PD-WM-03 — Exercise selection algorithm

- **Topic:** How exercises are chosen per session.
- **Background:** Needs deterministic rules (count, primary/accessory, muscle coverage, equipment).
- **Why required:** Defines what a session contains.
- **Options:** (A) Rule-based (N compound + M accessory per pattern, filtered by equipment/safety); (B) Template-instantiated (templates list slots; engine fills slots from catalog).
- **Advantages:** B: cleaner separation (Template vs Plan, rec #4), reusable; A: simpler.
- **Disadvantages:** B: requires template authoring (PD-EL/PD-VER-03).
- **Recommendation:** **B** — templates define slots; the engine deterministically fills them from the catalog using profile + safety filters.
- **Future packet impact:** 007 can generate/modify templates; 008 analyzes by slot.
- **Reversible:** Yes.
- **Timing:** **BLOCKING.**

### PD-WM-04 — Warm-up / cooldown

- **Topic:** Whether plans include warm-up/cooldown.
- **Background:** Not specified.
- **Why required:** Safety/UX, not core generation.
- **Options:** (A) Omit; (B) Generic warm-up/cooldown block; (C) Tailored.
- **Recommendation:** **B** (a generic, non-personalized block) for MVP.
- **Advantages/Disadvantages:** B: safety benefit, minimal effort / not tailored.
- **Future packet impact:** Minor.
- **Reversible:** Yes.
- **Timing:** **POSTPONABLE.**

### PD-WM-05 — Cardio prescription

- **Topic:** Whether/what cardio is prescribed (esp. endurance & fat-loss goals).
- **Background:** Goals include `improve_endurance` and `lose_weight`; no cardio policy.
- **Why required:** Those goals are under-served by resistance-only plans.
- **Options:** (A) No cardio (resistance only); (B) Cardio guidance blocks for relevant goals; (C) Full cardio programming.
- **Advantages:** B: covers goals with modest scope.
- **Disadvantages:** C: significant added modeling.
- **Recommendation:** **B** — include simple cardio blocks for endurance/fat-loss goals; parameters **Requires Product Decision**.
- **Future packet impact:** Nutrition (005) pairs with cardio for deficit; 008 tracks.
- **Reversible:** Yes.
- **Timing:** **BLOCKING** (decide include/exclude) / details deferrable.

---

# 3. Progression

### PD-PR-01 — Progression model

- **Topic:** How the plan advances over time.
- **Background:** No model defined; profile has experience but no strength baseline.
- **Why required:** Distinguishes a static plan from a program (rec #6 wants progression separate from generation).
- **Options:** (A) Linear progression (add reps/weight each session/week); (B) Double progression (reps then load); (C) RPE/RIR autoregulation; (D) None (static plan for MVP).
- **Advantages:** A/B: simple/deterministic; C: adaptive; D: least effort.
- **Disadvantages:** C: needs performance logging + RPE input; A/B: needs load tracking.
- **Recommendation:** **B (double progression)** expressed in reps/RIR to avoid needing absolute loads (see PD-PR-02); keep it in a separate progression ruleset.
- **Future packet impact:** 008 measures progression; 007 may autoregulate.
- **Reversible:** Yes.
- **Timing:** **BLOCKING** (choose model; a "none/static v1" is an acceptable finalized answer).

### PD-PR-02 — Load prescription basis

- **Topic:** How weights/intensity are prescribed given no strength baseline in the profile.
- **Background:** The assessment collects no 1RM or lifting history; `FitnessProfile` has no strength data.
- **Why required:** The engine cannot prescribe absolute kg without a baseline.
- **Options:** (A) Relative/self-selected ("choose a weight leaving ~2 reps in reserve"); (B) RPE/RIR targets; (C) Collect a strength baseline (extend assessment/profile — PD-PZ-01); (D) Bodyweight/relative only.
- **Advantages:** A/B: no new data, safe; C: enables absolute loads.
- **Disadvantages:** C: assessment change + more user effort/risk; A/B: less precise.
- **Recommendation:** **A + B (RIR-guided, self-selected loads)** for MVP; defer absolute-load prescription to a later strength-baseline decision (PD-PZ-01).
- **Future packet impact:** 007 could refine with logged performance; 008 tracks estimated 1RM later.
- **Reversible:** Yes.
- **Timing:** **BLOCKING.**

### PD-PR-03 — Progression triggers & increments

- **Topic:** What advances progression and by how much.
- **Background:** Depends on whether sessions are logged.
- **Why required:** Progression needs a trigger (completion, performance, time).
- **Options:** (A) Time-based (week N → parameters); (B) Completion-based (all target reps hit → advance); (C) Performance/logging-based.
- **Advantages:** A: works without logging; B/C: responsive but need session logging (PD-AN-01).
- **Disadvantages:** C: requires reliable logging.
- **Recommendation:** **A for MVP** (time/week-based within a mesocycle), upgrading to **B** once session logging lands.
- **Future packet impact:** 008 logging enables B/C.
- **Reversible:** Yes.
- **Timing:** **BLOCKING** (choose v1 trigger).

---

# 4. Deload

### PD-DL-01 — Deload policy

- **Topic:** Whether/when plans include deload weeks.
- **Background:** Not specified.
- **Why required:** Recovery/injury prevention for longer programs; optional for short MVP plans.
- **Options:** (A) None; (B) Fixed cadence (e.g., every 4th week reduce volume ~40–50%); (C) Autoregulated.
- **Advantages:** B: simple, safe; C: adaptive.
- **Disadvantages:** C: needs fatigue signals.
- **Recommendation:** **B** if plan horizon ≥ 4 weeks (PD-PER-02); otherwise **A**. Exact cadence **Requires Product Decision**.
- **Future packet impact:** 007/008 may adjust.
- **Reversible:** Yes.
- **Timing:** **POSTPONABLE.**

---

# 5. Recovery

### PD-RC-01 — Recovery spacing between sessions/muscles

- **Topic:** Minimum rest between training the same muscle group; rest-day placement.
- **Background:** Standard guidance (48h/muscle); scheduling depends on frequency.
- **Why required:** Prevents unsafe back-to-back overlap; affects weekly layout.
- **Options:** (A) Fixed rule (≥48h per muscle group; distribute rest days); (B) Ignore (user schedules freely).
- **Advantages:** A: safer, higher-quality plans.
- **Disadvantages:** A: constrains scheduling under high frequency.
- **Recommendation:** **A** with a documented spacing rule.
- **Future packet impact:** 008 adherence; 007 refinement.
- **Reversible:** Yes.
- **Timing:** **BLOCKING** (basic rule).

### PD-RC-02 — Recovery personalization from lifestyle (sleep/stress)

- **Topic:** Whether sleep/stress reduce volume/intensity.
- **Background:** `sleepHoursPerNight`/`stressLevel` are **assessment answers, not in `FitnessProfile`** → not available to the engine under rec #1.
- **Why required:** Would improve personalization but needs profile extension.
- **Options:** (A) Out of scope (don't use); (B) Extend `FitnessProfile` to include recovery inputs (PD-PZ-01).
- **Advantages:** A: no contract change; B: better personalization.
- **Disadvantages:** B: Packet 003 contract change.
- **Recommendation:** **A for Packet 004**; revisit via PD-PZ-01.
- **Future packet impact:** 007/008 could use recovery data if added.
- **Reversible:** Yes.
- **Timing:** **POSTPONABLE** (decide only if PD-PZ-01 opens the contract).

---

# 6. Volume

### PD-VOL-01 — Weekly volume targets

- **Topic:** Target sets per muscle group per week by experience.
- **Background:** Standard ranges exist; product's chosen numbers undocumented.
- **Why required:** Bounds how much the engine prescribes.
- **Options:** (A) Experience-based ranges (e.g., beginner lower, advanced higher); (B) Goal × experience.
- **Advantages:** B: more precise.
- **Disadvantages:** B: larger table.
- **Recommendation:** **A for MVP**; specific numbers **Requires Product Decision** (proposeable).
- **Future packet impact:** 008 compares actual vs target volume.
- **Reversible:** Yes.
- **Timing:** **BLOCKING.**

---

# 7. Intensity

### PD-INT-01 — Intensity representation

- **Topic:** How intensity is expressed to users.
- **Background:** Tied to PD-PR-02 (no strength baseline).
- **Why required:** Every prescribed set needs an intensity descriptor.
- **Options:** (A) RPE (6–10); (B) RIR (reps in reserve); (C) %1RM; (D) Qualitative (light/moderate/hard).
- **Advantages:** B: intuitive, no baseline; C: precise but needs 1RM.
- **Disadvantages:** C: infeasible without baseline; A/B: user education.
- **Recommendation:** **B (RIR)**, optionally shown with a qualitative label.
- **Future packet impact:** 007/008 read intensity from plans.
- **Reversible:** Yes.
- **Timing:** **BLOCKING.**

### PD-INT-02 — `recommendedIntensity` → parameters mapping

- **Topic:** How the profile's `low/moderate/high` maps to concrete caps.
- **Background:** `FitnessProfile.recommendedIntensity` is derived; its downstream effect is undefined.
- **Why required:** Safety-critical; ties intensity to the user's clearance/experience.
- **Options:** (A) Multiplier on volume/intensity (low reduces sets/RIR ceiling); (B) Discrete parameter sets per level.
- **Advantages:** B: explicit and auditable.
- **Disadvantages:** B: more config.
- **Recommendation:** **B** — explicit parameter caps per level; exact caps **Requires Product Decision** (safety, propose for sign-off).
- **Future packet impact:** 007 must honor caps.
- **Reversible:** Yes.
- **Timing:** **BLOCKING** (safety).

---

# 8. Scheduling

### PD-SCH-01 — Frequency → weekly schedule (and preferred days/duration gap)

- **Topic:** How sessions are laid out across the week.
- **Background:** `trainingFrequencyPerWeek` is in the profile; **`preferredWorkoutDays`, `preferredWorkoutTime`, `preferredWorkoutDurationMin` are NOT** (assessment answers only).
- **Why required:** Determines the weekly plan structure.
- **Options:** (A) Frequency-only scheduling (engine spaces N sessions evenly; user assigns days in UI); (B) Extend `FitnessProfile` with preferred days/duration (PD-PZ-01) for server-side scheduling.
- **Advantages:** A: no contract change; B: fully personalized schedule + duration-bounded sessions.
- **Disadvantages:** A: no day/duration personalization; B: Packet 003 change.
- **Recommendation:** **A for Packet 004** (schedule by count; duration bounding deferred), reconsider via PD-PZ-01.
- **Future packet impact:** 008 adherence by day; 007 scheduling.
- **Reversible:** Yes.
- **Timing:** **BLOCKING** (choose A vs B).

---

# 9. Periodization

### PD-PER-01 — Periodization model

- **Topic:** Long-term structure across weeks.
- **Background:** Not specified.
- **Options:** (A) None; (B) Linear; (C) Undulating (DUP).
- **Advantages:** B: simple structure; C: advanced.
- **Disadvantages:** C: complexity, needs logging.
- **Recommendation:** **A or B for MVP** (recommend simple linear within one mesocycle); DUP deferred.
- **Future packet impact:** 007 may introduce advanced periodization.
- **Reversible:** Yes.
- **Timing:** **POSTPONABLE** (but see PD-PER-02).

### PD-PER-02 — Plan horizon / mesocycle length

- **Topic:** How many weeks a generated plan spans.
- **Background:** A plan needs a time horizon; not specified.
- **Options:** (A) Single week (repeating); (B) Fixed block (e.g., 4 weeks); (C) Configurable.
- **Advantages:** A: simplest; B: enables progression/deload.
- **Disadvantages:** A: no built-in progression window.
- **Recommendation:** **B (a fixed multi-week block, e.g. 4 weeks)** to give progression/deload a home; exact length **Requires Product Decision**.
- **Future packet impact:** 008 measures across the block.
- **Reversible:** Yes (new version = new block).
- **Timing:** **BLOCKING** (needed to shape the WorkoutPlan model).

---

# 10. Equipment

### PD-EQ-01 — Equipment filtering

- **Topic:** Restrict exercises to `availableEquipment`.
- **Background:** Profile provides `availableEquipment` + `trainingLocation`.
- **Why required:** Plans must be performable with the user's equipment.
- **Options:** (A) Hard filter (only exercises whose equipment ⊆ available); (B) Filter + bodyweight fallback always allowed.
- **Advantages:** B: avoids empty selections for minimal equipment.
- **Disadvantages:** A: can fail for `bodyweight`-only users.
- **Recommendation:** **B** — always permit bodyweight; treat `full_gym` as all equipment.
- **Future packet impact:** 007 respects equipment.
- **Reversible:** Yes.
- **Timing:** **BLOCKING.**

### PD-EQ-02 — Substitution rules

- **Topic:** Swap unavailable-equipment exercises for equivalents.
- **Background:** Needed when a template slot's default exercise isn't available.
- **Options:** (A) Substitution table (barbell↔dumbbell↔machine by movement pattern); (B) Re-select from catalog by pattern+muscle.
- **Advantages:** B: simpler (reuse selection); A: predictable swaps.
- **Disadvantages:** A: table maintenance.
- **Recommendation:** **B** — substitution = re-selection within the same pattern/muscle filtered by equipment.
- **Future packet impact:** 007 substitutions.
- **Reversible:** Yes.
- **Timing:** **BLOCKING.**

---

# 11. Medical Safety

### PD-MS-01 — Contraindication exclusion rules

- **Topic:** Which movements are excluded for which contraindications/injuries.
- **Background:** Profile carries `contraindications`; no exclusion mapping exists.
- **Why required:** Core safety guarantee (rec #7).
- **Options:** (A) Pattern-level exclusions (e.g., back issue → exclude spinal-loading patterns); (B) Exercise-level tags; (C) Both.
- **Advantages:** C: robust.
- **Disadvantages:** Needs qualified input to define mappings.
- **Recommendation:** **C structure**; the actual clinical mappings are **Requires Product Decision** (medical/legal review).
- **Future packet impact:** 007 must not override safety exclusions.
- **Reversible:** Yes (rules updatable) — but errors carry user-safety risk.
- **Timing:** **BLOCKING** (structure + at least conservative default mappings).

### PD-MS-02 — `requiresMedicalClearance` behavior

- **Topic:** What the engine does when clearance is required.
- **Background:** Profile flags `requiresMedicalClearance`; behavior undefined.
- **Why required:** Safety/legal.
- **Options:** (A) Block generation until user confirms clearance; (B) Generate low-intensity only + prominent disclaimer; (C) Generate normally with disclaimer.
- **Advantages:** A: safest; B: usable + cautious.
- **Disadvantages:** A: friction; C: highest risk.
- **Recommendation:** **A or B** — recommend **B** (low-intensity + disclaimer) but this is **Requires Product Decision** (legal/medical).
- **Future packet impact:** 007 inherits the policy.
- **Reversible:** Yes (policy) — risk-sensitive.
- **Timing:** **BLOCKING.**

### PD-MS-03 — Pregnancy-specific handling

- **Topic:** How pregnancy (a flagged condition) is handled.
- **Background:** `pregnancy` is a clearance condition; no specific policy.
- **Why required:** Distinct medical guidance area.
- **Options:** (A) Treat as clearance-required (per PD-MS-02); (B) Dedicated pregnancy-safe programming.
- **Recommendation:** **A for MVP** (defer dedicated programming); **Requires Product Decision** (medical).
- **Advantages/Disadvantages:** A: simple, conservative / not tailored.
- **Future packet impact:** Possible future specialized track.
- **Reversible:** Yes.
- **Timing:** **BLOCKING** (at least fold into PD-MS-02).

### PD-MS-04 — Disclaimer & liability copy

- **Topic:** Legal disclaimer shown with generated plans.
- **Background:** Not authored; health/fitness liability concern.
- **Why required:** Legal/compliance.
- **Options:** (A) Standard fitness disclaimer; (B) Reuse the assessment safety acknowledgement.
- **Recommendation:** **Requires Product Decision** (legal) — do not invent legal text.
- **Advantages/Disadvantages:** n/a.
- **Future packet impact:** Applies across 004/007.
- **Reversible:** Yes.
- **Timing:** **BLOCKING** (before user-facing plans).

---

# 12. Personalization

### PD-PZ-01 — `FitnessProfile` field coverage & contract gaps

- **Topic:** Whether to extend the `FitnessProfile` contract with workout-relevant inputs.
- **Background:** Missing from the contract: preferred days/time/duration, sleep, stress, injuries (raw), strength baseline. Rec #1 says the engine consumes only `FitnessProfile`.
- **Why required:** Multiple decisions (PD-RC-02, PD-SCH-01, PD-PR-02, duration-bounding) depend on inputs not currently in the contract.
- **Options:** (A) Keep contract as-is; scope those features out of Packet 004; (B) Extend `FitnessProfile` (bump `profileVersion`, a Packet 003 change) to include selected inputs; (C) Hybrid — add only high-value fields (e.g., preferred days, duration).
- **Advantages:** A: no cross-packet change, fastest; C: targeted personalization; B: fullest.
- **Disadvantages:** B/C: modifies a shipped cross-packet contract + derivation.
- **Recommendation:** **A for Packet 004** (ship with current contract), and separately evaluate **C** as a Packet 003 follow-up if personalization proves necessary. Final call is **Requires Product Decision**.
- **Future packet impact:** Contract change affects 003/005/007/008 consumers.
- **Reversible:** Partially (contract additions are additive; removing is breaking).
- **Timing:** **BLOCKING** (gates PD-RC-02/PD-SCH-01 scope).

### PD-PZ-02 — Defaults for missing/optional inputs

- **Topic:** Behavior when optional profile fields are absent.
- **Background:** Many profile fields are optional.
- **Why required:** Deterministic generation must handle gaps.
- **Options:** (A) Documented safe defaults per field; (B) Require completeness before generation.
- **Recommendation:** **A** — defined defaults (conservative), so generation never fails on optional gaps.
- **Advantages/Disadvantages:** A: robust / must define defaults; B: simpler logic but blocks users.
- **Future packet impact:** 007 relies on same defaults.
- **Reversible:** Yes.
- **Timing:** **BLOCKING.**

### PD-PZ-03 — Regeneration on profile change

- **Topic:** What happens to a plan when a new assessment version is submitted.
- **Background:** Assessment is versioned; plan consumes the profile.
- **Why required:** Defines plan lifecycle vs profile lifecycle.
- **Options:** (A) Manual regenerate (user opts in); (B) Auto-regenerate → new plan version; (C) Notify only.
- **Recommendation:** **A** (manual regenerate) for MVP; auto/notify deferred (notifications are out of scope now).
- **Advantages/Disadvantages:** A: predictable, no surprise overwrites / user must act.
- **Future packet impact:** 007/008 track regenerations.
- **Reversible:** Yes.
- **Timing:** **BLOCKING** (defines lifecycle).

---

# 13. Versioning

### PD-VER-01 — Plan versioning model

- **Topic:** How workout plans are versioned.
- **Background:** Rec #5 requests assessment-style versioning.
- **Why required:** History, auditability, safe regeneration.
- **Options:** (A) Append-only immutable versions (aggregate + versions table + submit-style RPC), mirroring Fitness Assessment; (B) Mutable plan with edit history.
- **Advantages:** A: consistent with existing pattern, auditable, immutable snapshots.
- **Disadvantages:** A: more tables/RPC.
- **Recommendation:** **A** — reuse the Packet 003 versioning pattern (`current_profile_id()` RLS helper, owner-only, immutable versions).
- **Future packet impact:** 008 reads version history; 007 creates versions.
- **Reversible:** Yes (model choice), though data shape is a migration.
- **Timing:** **BLOCKING** (recommendation already aligned — low-risk to finalize).

### PD-VER-02 — Version triggers

- **Topic:** What creates a new plan version.
- **Background:** Regeneration, progression updates, manual edits.
- **Options:** (A) Regeneration only; (B) Regeneration + progression advancement; (C) + manual edits.
- **Recommendation:** **A for MVP** (each generation/regeneration = a new immutable version); progression tracked within the version's schedule.
- **Advantages/Disadvantages:** A: simple / progression lives inside a version.
- **Future packet impact:** 008 analytics granularity.
- **Reversible:** Yes.
- **Timing:** **BLOCKING.**

### PD-VER-03 — Template versioning

- **Topic:** Whether plans pin the template version they were built from.
- **Background:** Templates may evolve.
- **Options:** (A) Snapshot template content into the plan version (no separate template versioning); (B) Version templates and reference by version.
- **Recommendation:** **A** — snapshot the resolved plan into the immutable version (templates can evolve freely; existing plans are unaffected).
- **Advantages/Disadvantages:** A: simplest, immutable / duplicated content.
- **Future packet impact:** Minimal.
- **Reversible:** Yes.
- **Timing:** **POSTPONABLE** (A is a safe default now).

---

# 14. Analytics

### PD-AN-01 — Workout data captured for Packet 008

- **Topic:** What session/plan data to persist for future analytics.
- **Background:** Packet 008 (Progress Analytics) will consume workout data; its needs aren't specified yet.
- **Why required:** Avoid a later migration by capturing key fields now.
- **Options:** (A) Minimal (plan versions + completion flags); (B) Detailed session logs (per-set actual reps/load/RIR); (C) Nothing until 008.
- **Advantages:** B: richest analytics; A: low effort, forward-compatible.
- **Disadvantages:** B: requires session-logging UI (adjacent scope); C: migration later.
- **Recommendation:** **A now** (capture plan versions + session completion), design the schema to allow **B** later; detailed logging is its own decision/scope.
- **Future packet impact:** Directly shapes 008.
- **Reversible:** Partially (additive later).
- **Timing:** **POSTPONABLE** (but decide the minimal capture set before finalizing the DB model).

### PD-AN-02 — Adherence definition

- **Topic:** How "adherence" is measured.
- **Background:** Not defined.
- **Recommendation:** **Requires Product Decision** (define with Packet 008); default candidate: completed sessions ÷ scheduled sessions.
- **Advantages/Disadvantages:** n/a.
- **Future packet impact:** 008 metric.
- **Reversible:** Yes.
- **Timing:** **POSTPONABLE.**

---

# 15. Future AI Integration

### PD-AI-01 — Deterministic ↔ AI extension seam

- **Topic:** How Packet 007 will plug AI generation in later.
- **Background:** Rec #2 keeps 004 deterministic; 007 owns AI.
- **Why required:** Designing a seam now avoids rework.
- **Options:** (A) Define a `WorkoutGenerator` interface (deterministic impl now; AI impl in 007); (B) No seam (refactor later).
- **Advantages:** A: clean future swap, mirrors provider-abstraction philosophy.
- **Disadvantages:** A: slight upfront abstraction.
- **Recommendation:** **A** — define the generator interface + `WorkoutPlan` contract so 007 can provide an alternate generator without changing consumers.
- **Future packet impact:** 006 (AI infra) + 007 (AI Coach) implement against the seam.
- **Reversible:** Yes.
- **Timing:** **POSTPONABLE** (design-only; recommend doing it in 004 since it's cheap).

### PD-AI-02 — AI input/output contracts

- **Topic:** What data AI will consume/produce.
- **Background:** 006/007 not yet specified.
- **Recommendation:** Defer to Packet 006/007; ensure `FitnessProfile` + `WorkoutPlan` + (later) session history are the stable inputs.
- **Advantages/Disadvantages:** n/a.
- **Future packet impact:** 006/007.
- **Reversible:** Yes.
- **Timing:** **POSTPONABLE.**

---

# Summary — Must finalize before Packet 004

**BLOCKING (finalize first):**
PD-EL-01, PD-EL-02, PD-EL-03, PD-EL-04 (+MS mappings), PD-WM-01, PD-WM-02, PD-WM-03, PD-WM-05 (include/exclude), PD-PR-01, PD-PR-02, PD-PR-03, PD-RC-01, PD-VOL-01, PD-INT-01, PD-INT-02, PD-SCH-01, PD-PER-02, PD-EQ-01, PD-EQ-02, PD-MS-01, PD-MS-02, PD-MS-03, PD-MS-04, PD-PZ-01, PD-PZ-02, PD-PZ-03, PD-VER-01, PD-VER-02.

**POSTPONABLE (safe defaults / later packets):**
PD-EL-05, PD-WM-04, PD-DL-01, PD-RC-02, PD-PER-01, PD-VER-03, PD-AN-01, PD-AN-02, PD-AI-01, PD-AI-02.

**Explicitly `Requires Product Decision` (no basis in current docs — need product/medical/legal input):**
The concrete tables/values in PD-WM-01/02, PD-VOL-01, PD-INT-02, PD-PER-02; the clinical mappings in PD-EL-04 / PD-MS-01 / PD-MS-03; the clearance policy PD-MS-02; the disclaimer text PD-MS-04; the contract-extension call PD-PZ-01; and PD-AN-02.

**Highest-risk / highest-leverage decisions:** PD-PZ-01 (contract scope), PD-PR-02 + PD-INT-01 (no strength baseline → intensity model), and the PD-MS-* safety/legal cluster. Resolving these unblocks most of the rest.

---

_This document lists decisions only; it invents no product behavior. Packet 004 will be specified after these are resolved._
