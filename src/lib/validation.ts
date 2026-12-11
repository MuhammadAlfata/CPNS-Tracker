import { z } from "zod";

export const sectionSchema = z.enum(["TWK", "TIU", "TKP"]);
export const difficultySchema = z.enum(["EASY", "MEDIUM", "HARD", "UNKNOWN"]);
export const practiceModeSchema = z.enum(["ASSISTED", "INDEPENDENT_UNTIMED", "TIMED"]);
export const familiaritySchema = z.enum(["NEW", "REPEATED", "UNKNOWN"]);

export const manualPracticeSchema = z
  .object({
    date: z.string().min(1, "Tanggal latihan wajib diisi"),
    section: sectionSchema,
    topicId: z.string().min(1, "Topik wajib dipilih"),
    subtopicId: z.string().nullable().optional(),
    totalQuestions: z.number().int().positive("Jumlah soal harus lebih besar dari nol"),
    correctAnswers: z.number().int().min(0).nullable(),
    incorrectAnswers: z.number().int().min(0).nullable(),
    skippedQuestions: z.number().int().min(0).default(0),
    earnedPoints: z.number().min(0).nullable(),
    durationSec: z.number().positive("Durasi harus lebih dari 0 detik jika diisi").nullable(),
    difficulty: difficultySchema.default("UNKNOWN"),
    practiceMode: practiceModeSchema,
    familiarity: familiaritySchema,
    questionSetId: z.string().default(""),
    source: z.string().default(""),
    confidenceLevel: z.number().int().min(1).max(5).nullable().optional(),
    notes: z.string().default(""),
    isRetentionCheck: z.boolean().default(false),
    retentionIntervalDays: z.number().int().positive().nullable().optional(),
    interveningPractice: z.boolean().default(false),
  })
  .superRefine((val, ctx) => {
    if (val.section === "TKP") {
      if (val.earnedPoints === null || val.earnedPoints === undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["earnedPoints"],
          message: "Poin TKP wajib diisi",
        });
      } else if (val.earnedPoints > val.totalQuestions * 5) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["earnedPoints"],
          message: `Poin TKP tidak boleh melebihi ${val.totalQuestions * 5} (5 x jumlah soal)`,
        });
      }
      if (val.skippedQuestions > val.totalQuestions) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["skippedQuestions"],
          message: "Soal dilewati tidak boleh melebihi jumlah soal",
        });
      }
    } else {
      if (val.correctAnswers === null || val.correctAnswers === undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["correctAnswers"],
          message: "Jumlah jawaban benar wajib diisi untuk TIU dan TWK",
        });
      } else {
        const incorrect = val.incorrectAnswers ?? val.totalQuestions - val.correctAnswers - val.skippedQuestions;
        if (incorrect < 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["correctAnswers"],
            message: "Jumlah benar + dilewati tidak boleh melebihi total soal",
          });
        }
        if (val.correctAnswers + incorrect + val.skippedQuestions !== val.totalQuestions) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["incorrectAnswers"],
            message: "Jumlah benar, salah, dan dilewati harus sama dengan total soal",
          });
        }
      }
    }
  });

export const tryoutInputSchema = z.object({
  date: z.string().min(1, "Tanggal tryout wajib diisi"),
  name: z.string().min(1, "Nama tryout wajib diisi"),
  platform: z.string().default(""),
  examProfileId: z.string().min(1),
  twkScore: z.number().min(0).max(150),
  tiuScore: z.number().min(0).max(175),
  tkpScore: z.number().min(0).max(225),
  totalQuestions: z.number().int().positive().default(110),
  durationMinutes: z.number().positive().nullable(),
  unansweredCount: z.number().int().min(0).default(0),
  condition: z.enum(["TIMED_FULL", "UNTIMED", "PARTIAL"]).default("TIMED_FULL"),
  notes: z.string().default(""),
});

export const timerSetupSchema = z
  .object({
    questionCount: z.number().int().positive("Jumlah soal minimal 1"),
    questionTimeSec: z.number().int().positive("Waktu per soal minimal 1 detik"),
    warningThresholdSec: z.number().int().min(0, "Ambang peringatan tidak boleh negatif"),
  })
  .superRefine((val, ctx) => {
    if (val.warningThresholdSec >= val.questionTimeSec) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["warningThresholdSec"],
        message: "Ambang peringatan harus lebih kecil dari durasi per soal",
      });
    }
  });
