import type { AppDatabase, ExamProfile, SectionCode, Topic } from "@/types/domain";

export const ANALYTICS_VERSION = "1.0.0";

export const SKD_2024_PROFILE: ExamProfile = {
  id: "skd-cpns-2024",
  name: "SKD CPNS 2024 (Umum)",
  isHistorical: true,
  durationMinutes: 100,
  totalQuestions: 110,
  maxTotalScore: 550,
  sections: {
    TWK: {
      section: "TWK",
      questions: 30,
      maxScore: 150,
      passingGrade: 65,
      pointsPerCorrect: 5,
    },
    TIU: {
      section: "TIU",
      questions: 35,
      maxScore: 175,
      passingGrade: 80,
      pointsPerCorrect: 5,
    },
    TKP: {
      section: "TKP",
      questions: 45,
      maxScore: 225,
      passingGrade: 166,
      maxPointsPerQuestion: 5,
    },
  },
};

function makeTopic(
  id: string,
  section: SectionCode,
  category: string,
  name: string,
  subtopics: string[] = [],
  targetTimeSec = 60
): Topic {
  const now = new Date().toISOString();
  return {
    id,
    section,
    category,
    name,
    subtopics: subtopics.map((sub, idx) => ({
      id: `${id}-sub-${idx + 1}`,
      name: sub,
      completed: false,
    })),
    learningStatus: "NOT_STARTED",
    completedAt: null,
    targetTimeSec,
    targetDifficulty: "MEDIUM",
    notes: "",
    archived: false,
    statusHistory: [],
    createdAt: now,
  };
}

export function createInitialTopics(): Topic[] {
  return [
    // TIU (Section 4.1)
    makeTopic("tiu-verbal-analogi", "TIU", "Kemampuan verbal", "Analogi", ["Hubungan kata", "Analogi kalimat"], 45),
    makeTopic("tiu-verbal-silogisme", "TIU", "Kemampuan verbal", "Silogisme", ["Penarikan kesimpulan", "Ekuivalensi logika"], 55),
    makeTopic("tiu-verbal-analitis", "TIU", "Kemampuan verbal", "Analitis", ["Urutan posisi", "Jadwal dan kombinasi"], 75),
    makeTopic("tiu-numerik-berhitung", "TIU", "Kemampuan numerik", "Berhitung", ["Operasi cepat", "Aljabar dasar"], 50),
    makeTopic("tiu-numerik-deret", "TIU", "Kemampuan numerik", "Deret angka", ["Pola aritmetika", "Pola bertingkat", "Fibonacci"], 50),
    makeTopic("tiu-numerik-perbandingan-kuantitatif", "TIU", "Kemampuan numerik", "Perbandingan kuantitatif", ["Hubungan X dan Y", "Pertidaksamaan"], 55),
    makeTopic("tiu-numerik-soal-cerita", "TIU", "Kemampuan numerik", "Soal cerita numerik", ["Permodelan persamaan"], 65),
    makeTopic("tiu-aritmetika-pecahan", "TIU", "Aritmetika", "Pecahan & persentase", ["Pecahan", "Persentase", "Rata-rata", "Aritmetika sosial"], 55),
    makeTopic("tiu-perbandingan-rasio", "TIU", "Perbandingan", "Senilai, berbalik nilai, rasio", ["Senilai", "Berbalik nilai", "Rasio campuran"], 55),
    makeTopic("tiu-soal-cerita-terapan", "TIU", "Soal cerita", "Kecepatan, jarak, waktu, usia, pekerjaan", ["Kecepatan jarak waktu", "Usia", "Pekerjaan bersama"], 65),
    makeTopic("tiu-figural", "TIU", "Kemampuan figural", "Analogi, ketidaksamaan, serial gambar", ["Analogi gambar", "Ketidaksamaan", "Serial gambar"], 45),

    // TWK (Section 4.2)
    makeTopic("twk-nasionalisme", "TWK", "Nasionalisme", "Sejarah nasional & perjuangan", ["Sejarah nasional", "Sumpah Pemuda", "Perjuangan kemerdekaan"], 45),
    makeTopic("twk-integritas", "TWK", "Integritas", "Integritas & antikorupsi", ["Kejujuran", "Tanggung jawab", "Antikorupsi"], 45),
    makeTopic("twk-bela-negara", "TWK", "Bela negara", "Hak dan kewajiban warga negara", ["Ancaman negara", "Peran warga negara"], 45),
    makeTopic("twk-pilar-negara", "TWK", "Pilar negara", "Pancasila, UUD 1945, NKRI, Bhinneka", ["Pancasila", "UUD 1945", "NKRI", "Bhinneka Tunggal Ika"], 50),
    makeTopic("twk-bahasa-indonesia", "TWK", "Bahasa Indonesia", "Kalimat efektif & pemahaman bacaan", ["Kalimat efektif", "Pemahaman bacaan", "Kebahasaan"], 55),

    // TKP (Section 4.3)
    makeTopic("tkp-pelayanan-publik", "TKP", "Pelayanan publik", "Pelayanan publik", ["Responsivitas", "Empati layanan"], 50),
    makeTopic("tkp-jejaring-kerja", "TKP", "Jejaring kerja", "Jejaring kerja", ["Kolaborasi", "Komunikasi tim"], 50),
    makeTopic("tkp-sosial-budaya", "TKP", "Sosial budaya", "Sosial budaya", ["Keberagaman", "Adaptasi lingkungan"], 50),
    makeTopic("tkp-tik", "TKP", "Teknologi informasi dan komunikasi", "Teknologi informasi dan komunikasi", ["Literasi digital", "Efisiensi kerja digital"], 50),
    makeTopic("tkp-profesionalisme", "TKP", "Profesionalisme", "Profesionalisme", ["Integritas kerja", "Fokus tugas"], 50),
    makeTopic("tkp-antiradikalisme", "TKP", "Antiradikalisme", "Antiradikalisme", ["Moderasi", "Pencegahan radikalisme"], 50),
  ];
}

export function createEmptyDatabase(): AppDatabase {
  return {
    schemaVersion: 1,
    analyticsVersion: ANALYTICS_VERSION,
    examProfiles: [SKD_2024_PROFILE],
    topics: createInitialTopics(),
    practiceSessions: [],
    pomodoroLogs: [],
    tryoutSessions: [],
    mistakes: [],
    studyTasks: [],
    reviewSchedule: [],
    notes: [],
    settings: {
      examDate: null,
      activeExamProfileId: SKD_2024_PROFILE.id,
      targets: {
        twk: 125,
        tiu: 145,
        tkp: 200,
        total: 470,
      },
      standardThresholds: {
        weakMax: 50,
        developingMax: 70,
        proficientMax: 85,
      },
      tkpThresholds: {
        weakMax: 65,
        developingMax: 78,
        proficientMax: 88,
      },
      timerPreferences: {
        defaultQuestionTimeSec: 60,
        warningThresholdSec: 5,
        autoNext: false,
        transitionDelaySec: 2,
        soundEnabled: false,
        pomodoroFocusMin: 25,
        pomodoroShortBreakMin: 5,
        pomodoroLongBreakMin: 15,
      },
      theme: "system",
    },
  };
}
