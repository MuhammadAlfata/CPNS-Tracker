# PRODUCT REQUIREMENTS DOCUMENT

# App Name: SKD Lab

*Personal Learning Tracker and Diagnostic Analytics Platform*

**Version 1.0**

## 1. Product overview

SKD Mastery Tracker merupakan aplikasi berbasis web untuk membantu peserta CPNS merencanakan pembelajaran, mencatat hasil latihan, memonitor perkembangan kemampuan, mengevaluasi kesiapan ujian, dan menentukan strategi peningkatan performa berdasarkan data.

Aplikasi menggunakan pendekatan self-regulated learning yang mencakup tiga tahapan utama.

- **Planning** melalui penetapan target dan perencanaan belajar.
- **Performance monitoring** melalui pencatatan hasil latihan dan tryout.
- **Self-reflection** melalui analitik, evaluasi kesalahan, dan rekomendasi perbaikan.

Aplikasi tidak mengharuskan pengguna mengerjakan soal di dalam platform. Pengguna dapat belajar melalui buku, YouTube, kursus, aplikasi tryout, maupun sumber eksternal lainnya, kemudian memasukkan hasil latihan secara manual.

## 2. Product objectives

- Mengetahui perkembangan kemampuan setiap topik SKD.
- Mengidentifikasi kelemahan spesifik pengguna.
- Mengukur ketepatan, kecepatan, konsistensi, dan retensi.
- Membedakan aktivitas belajar dengan peningkatan kemampuan.
- Mengevaluasi kesiapan berdasarkan target nilai SKD.
- Menghasilkan rekomendasi belajar berdasarkan performa aktual.
- Membantu pengguna mengalokasikan waktu belajar secara efisien.

## 3. Navigation structure

| Halaman | Fungsi utama |
|---|---|
| Dashboard | Ringkasan perkembangan kemampuan |
| Study Planner | Jadwal dan target pembelajaran |
| Learning Topics | Pengelolaan materi TWK, TIU, dan TKP |
| Practice Log | Pencatatan hasil latihan |
| Tryout Tracker | Pencatatan simulasi ujian |
| Analytics | Analisis kemampuan dan perkembangan |
| Mistake Journal | Dokumentasi dan analisis kesalahan |
| Review Center | Penjadwalan latihan ulang |
| Notes | Catatan materi, rumus, dan strategi |
| Settings | Pengaturan target dan preferensi |

## 4. Learning topic management

### 4.1 Tes Intelegensia Umum (TIU)

| Kategori | Topik latihan |
|---|---|
| Kemampuan verbal | Analogi, silogisme, analitis |
| Kemampuan numerik | Berhitung, deret angka, perbandingan kuantitatif, soal cerita |
| Aritmetika | Pecahan, persentase, rata-rata, aritmetika sosial |
| Perbandingan | Senilai, berbalik nilai, rasio |
| Soal cerita | Kecepatan, jarak, waktu, usia, pekerjaan |
| Kemampuan figural | Analogi gambar, ketidaksamaan, serial gambar |

### 4.2 Tes Wawasan Kebangsaan (TWK)

| Kategori | Topik latihan |
|---|---|
| Nasionalisme | Sejarah nasional, Sumpah Pemuda, perjuangan kemerdekaan |
| Integritas | Kejujuran, tanggung jawab, antikorupsi |
| Bela negara | Hak dan kewajiban warga negara |
| Pilar negara | Pancasila, UUD 1945, NKRI, Bhinneka Tunggal Ika |
| Bahasa Indonesia | Kalimat efektif, pemahaman bacaan, kebahasaan |

### 4.3 Tes Karakteristik Pribadi (TKP)

| Kategori |
|---|
| Pelayanan publik |
| Jejaring kerja |
| Sosial budaya |
| Teknologi informasi dan komunikasi |
| Profesionalisme |
| Antiradikalisme |

Daftar tersebut merupakan taksonomi pembelajaran awal. Pengguna dapat menambahkan, mengubah, menghapus, mengarsipkan, dan membuat subtopik sendiri.

### 4.4 Topic status

Setiap topik memiliki dua status independen.

**Learning status**

- Not Started
- In Progress
- Completed

**Performance status**

- Not Assessed
- Insufficient Evidence
- Weak
- Developing
- Proficient
- Mastered

Mencentang materi sebagai Completed tidak otomatis mengubah status performa menjadi Mastered.

Sistem menyimpan tanggal penyelesaian materi, tanggal terakhir latihan, riwayat perubahan status, dan catatan pengguna.

## 5. Practice Log

### 5.1 Manual practice entry

Fitur utama untuk mencatat hasil latihan dari berbagai sumber pembelajaran.

| Field | Tipe | Ketentuan |
|---|---|---|
| Practice date | Date and time | Wajib |
| Section | Select | Wajib |
| Topic | Select | Wajib |
| Subtopic | Select | Opsional |
| Total questions | Integer | Wajib |
| Correct answers | Integer | Wajib untuk TIU dan TWK |
| Incorrect answers | Integer | Otomatis atau manual |
| Skipped questions | Integer | Default 0 |
| Earned points | Number | Wajib untuk TKP |
| Duration | Minutes and seconds | Opsional |
| Difficulty | Easy, Medium, Hard, Unknown | Default Unknown |
| Practice mode | Assisted, Independent Untimed, Timed | Wajib |
| Question familiarity | New, Repeated, Unknown | Wajib |
| Question set ID | Text | Opsional |
| Source | Text or URL | Opsional |
| Error categories | Multiple select | Opsional |
| Confidence level | Scale 1–5 | Opsional |
| Notes | Rich text | Opsional |

### 5.2 Quick entry

Sediakan mode pencatatan cepat sehingga pengguna tidak perlu mengisi seluruh informasi setiap kali selesai latihan.

Informasi minimum terdiri dari topik, jumlah soal, jumlah jawaban benar atau poin TKP, dan kondisi latihan.

Informasi tambahan dapat dilengkapi kemudian.

### 5.3 Automatic calculation

Untuk TIU dan TWK, sistem menghitung secara otomatis persentase jawaban benar, persentase kesalahan, soal yang dilewati, skor latihan, serta rata-rata waktu pengerjaan.

Untuk TKP, sistem menggunakan persentase pencapaian poin maksimum, bukan persentase jawaban benar.

### 5.4 Data validation

- Jumlah soal harus lebih besar dari nol.
- Jumlah benar, salah, dan dilewati harus sesuai total soal.
- Poin TKP tidak boleh melebihi lima kali jumlah soal jika menggunakan profil penilaian SKD 2024.
- Durasi kosong tidak boleh dianggap nol detik.
- Latihan yang sama harus dapat diedit dan dihapus tanpa menggandakan statistik.
- Seluruh perubahan data harus memperbarui analitik secara otomatis.

## 6. Diagnostic learning analytics

### 6.1 Accuracy analytics

Mengukur proporsi jawaban benar terhadap seluruh soal yang diberikan.

**Accuracy = Total Correct Answers / Total Questions × 100**

Gunakan agregasi berdasarkan jumlah soal, bukan rata-rata sederhana dari persentase setiap sesi.

Untuk TKP, gunakan earned points dibagi maximum possible points.

### 6.2 Speed analytics

Mengukur rata-rata waktu pengerjaan soal dan kemampuan menyelesaikan latihan dalam batas waktu.

**Average Time per Question = Total Duration / Total Questions**

Sistem menampilkan rata-rata waktu per soal yang diberikan, jumlah soal yang tidak selesai, serta jumlah jawaban benar per menit.

Target waktu dapat ditentukan untuk setiap topik.

Sistem tidak boleh mengklaim mengetahui waktu penyelesaian setiap jawaban benar jika pengguna hanya memasukkan durasi keseluruhan sesi.

### 6.3 Consistency analytics

Mengukur kestabilan performa melalui variasi hasil beberapa sesi yang sebanding.

Gunakan standard deviation dari akurasi atau pencapaian poin pada maksimal lima sesi terbaru.

| Standard deviation | Interpretasi awal |
|---|---|
| 0–5 poin persentase | Stabil |
| Lebih dari 5–10 | Cukup stabil |
| Lebih dari 10–15 | Tidak stabil |
| Lebih dari 15 | Sangat fluktuatif |

Tampilkan juga nilai tertinggi, terendah, dan rentang performa.

### 6.4 Improvement analytics

Bandingkan performa periode terbaru dengan periode sebelumnya menggunakan dua kelompok sesi yang tidak tumpang tindih.

**Improvement = Recent Accuracy − Previous Accuracy**

Perbandingan dilakukan dengan mempertimbangkan topik, tingkat kesulitan, jenis latihan, familiaritas soal, dan batas waktu.

Jangan menganggap peningkatan nilai dari soal yang lebih mudah sebagai bukti peningkatan kemampuan.

### 6.5 Retention analytics

Mengukur kemampuan pengguna mempertahankan materi setelah jeda belajar.

Sistem menyediakan retention check setelah 1, 3, 7, 14, dan 30 hari.

Evaluasi retensi utama dilakukan setelah minimal tujuh hari menggunakan soal baru dengan kesulitan sebanding tanpa bantuan.

Jika pengguna mempelajari kembali materi sebelum evaluasi, sistem harus mencatatnya sebagai kondisi latihan ulang.

Retensi tidak boleh dihitung hanya berdasarkan lamanya waktu sejak terakhir belajar.

### 6.6 Difficulty performance

Sistem menampilkan performa berdasarkan tingkat kesulitan.

- Easy performance.
- Medium performance.
- Hard performance.
- Unknown difficulty performance.

Akurasi soal mudah tidak boleh langsung digunakan untuk menyimpulkan penguasaan soal sulit.

Tingkat kesulitan yang dimasukkan pengguna merupakan estimasi subjektif, sehingga perlu ditampilkan sebagai keterbatasan data.

### 6.7 Learning efficiency

Mengukur hubungan antara waktu belajar dan peningkatan performa.

Indikator mencakup jumlah jam belajar per topik, jumlah soal yang dikerjakan, jawaban benar per menit, serta perubahan akurasi antarperiode.

Indikator ini bersifat deskriptif dan tidak membuktikan bahwa durasi belajar tertentu menyebabkan peningkatan kemampuan.

## 7. Mastery estimation engine

Mastery merupakan estimasi penguasaan berdasarkan hasil latihan, bukan berdasarkan jumlah materi yang telah diselesaikan.

### 7.1 Evidence eligibility

Bukti utama penguasaan berasal dari latihan dengan kondisi berikut.

- Dikerjakan secara mandiri.
- Menggunakan soal baru.
- Tingkat kesulitan diketahui.
- Hasil latihan tercatat secara lengkap.
- Berasal dari beberapa paket soal berbeda.

Latihan dengan bantuan atau pengulangan soal yang sama tetap dicatat, tetapi dipisahkan dari estimasi kemampuan mandiri.

### 7.2 Minimum evidence

Sebelum memberikan kesimpulan penguasaan topik, sistem memerlukan setidaknya 30 soal, tiga sesi latihan, dan dua paket soal berbeda.

Gunakan maksimal lima sesi terbaru dalam periode 30 hari sebagai indikator kemampuan terkini.

Apabila data tidak mencukupi, tampilkan Insufficient Evidence beserta jumlah data yang telah tersedia.

### 7.3 Performance classification

| Performa | Status |
|---|---|
| Belum pernah dinilai | Not Assessed |
| Bukti belum mencukupi | Insufficient Evidence |
| Di bawah 50% | Weak |
| 50–69% | Developing |
| 70–84% | Proficient |
| 85% atau lebih | Kandidat Mastered |

Status Mastered baru diberikan apabila pengguna juga menunjukkan performa stabil, memenuhi target waktu, memiliki bukti dari soal dengan kesulitan target, serta berhasil dalam evaluasi retensi.

Jika indikator tambahan belum tersedia, status tetap Proficient dengan keterangan bahwa bukti mastery belum lengkap.

Threshold TKP dapat dikonfigurasi secara terpisah.

### 7.4 Evidence strength

Tampilkan kekuatan bukti pada setiap estimasi.

| Evidence strength | Ketentuan awal |
|---|---|
| Low | Kurang dari 30 soal atau tiga sesi |
| Moderate | Minimal 30 soal, tiga sesi, dua paket |
| Stronger | Minimal 100 soal, lima sesi, tiga paket, dan mencakup beberapa hari |

Evidence strength menunjukkan cakupan data yang tersedia, bukan probabilitas statistik bahwa estimasi kemampuan benar.

## 8. Mistake Journal

Setiap kesalahan dapat dikategorikan untuk mengetahui penyebab rendahnya performa.

| Kategori | Deskripsi |
|---|---|
| Conceptual error | Tidak memahami konsep |
| Calculation error | Kesalahan perhitungan |
| Formula error | Salah menggunakan rumus |
| Misinterpretation | Salah memahami pertanyaan |
| Careless error | Kurang teliti |
| Time pressure | Kehabisan waktu |
| Knowledge gap | Tidak mengetahui informasi |
| Poor strategy | Strategi penyelesaian tidak efisien |
| Guessing | Menebak jawaban |

Pengguna dapat menyimpan teks soal, screenshot, jawaban sendiri, jawaban benar, pembahasan, strategi alternatif, serta catatan refleksi.

Setiap entri terhubung dengan topik dan sesi latihan terkait.

Sistem menampilkan frekuensi kesalahan berdasarkan kesalahan yang benar-benar dicatat, termasuk persentase kesalahan yang belum dikategorikan.

## 9. Tryout Tracker

Pengguna dapat memasukkan hasil simulasi SKD secara manual.

### 9.1 Historical examination profile

Gunakan profil SKD CPNS 2024 sebagai konfigurasi awal yang dapat diperbarui.

| Section | Soal | Maksimum | Ambang batas umum |
|---|---|---|---|
| TWK | 30 | 150 | 65 |
| TIU | 35 | 175 | 80 |
| TKP | 45 | 225 | 166 |
| Total | 110 | 550 | — |

Durasi standar 100 menit.

### 9.2 Tryout input

- Tanggal dan nama tryout.
- Platform atau sumber tryout.
- Profil penilaian.
- Nilai TWK, TIU, dan TKP.
- Jumlah soal dan durasi.
- Jumlah soal yang tidak terjawab.
- Kondisi simulasi.
- Breakdown per topik jika tersedia.
- Catatan evaluasi.

### 9.3 Tryout analytics

- Latest score.
- Personal best.
- Average of last five tryouts.
- Score trend.
- Section improvement.
- Passing grade achievement.
- Target score gap.
- Time management performance.
- Consistency of target achievement.

Nilai tryout yang tidak memiliki rincian per topik tidak boleh digunakan untuk mengestimasi penguasaan topik tertentu.

## 10. Exam readiness assessment

Sistem mengevaluasi kesiapan berdasarkan tryout penuh dengan profil penilaian, durasi, dan kondisi pengerjaan yang sebanding.

Pisahkan tiga indikator utama.

**Passing grade readiness**

Kemampuan memenuhi seluruh persyaratan ambang batas pada profil seleksi yang dipilih.

**Personal target readiness**

Kemampuan mencapai target nilai pribadi secara konsisten.

**Topic mastery readiness**

Cakupan topik yang telah memiliki bukti penguasaan.

Contoh konfigurasi target pribadi.

| Section | Target |
|---|---|
| TWK | 125 |
| TIU | 145 |
| TKP | 200 |
| Total | 470 |

Status kesiapan ujian menggunakan minimal lima tryout penuh yang sebanding.

Apabila pengguna memenuhi seluruh target dalam empat dari lima tryout, sistem dapat menampilkan Consistently Meeting Target.

Sistem tidak boleh menampilkan probabilitas kelulusan CPNS tanpa data kompetisi, formasi, dan model prediksi yang tervalidasi.

## 11. Adaptive recommendation engine

Sistem menghasilkan rekomendasi belajar berdasarkan aturan yang dapat dijelaskan.

| Kondisi | Rekomendasi |
|---|---|
| Akurasi rendah | Pelajari kembali konsep dasar |
| Akurasi tinggi, waktu lambat | Latihan speed drill |
| Akurasi rendah, waktu cepat | Fokus pada ketelitian |
| Performa tidak stabil | Latihan terstruktur dengan kesulitan sebanding |
| Banyak kesalahan perhitungan | Latihan aritmetika dasar |
| Performa menurun setelah jeda | Retention practice |
| Soal mudah dikuasai | Tingkatkan kesulitan |
| Bukti belum mencukupi | Lakukan diagnostic assessment |
| Target tercapai secara stabil | Maintenance practice |

Setiap rekomendasi harus menampilkan data yang mendasarinya, topik yang perlu dipelajari, jenis latihan, jumlah soal yang disarankan, dan target keberhasilan.

Rekomendasi awal menggunakan rule-based engine tanpa ketergantungan pada layanan generative AI.

## 12. Study Planner

Pengguna dapat menentukan jadwal belajar berdasarkan hari, durasi, topik, dan target.

Fitur mencakup weekly planner, daily learning tasks, custom study schedule, automatic review queue, countdown ujian, serta pengaturan ulang tugas yang belum selesai.

Prioritas belajar ditentukan oleh kesenjangan performa, urgensi review, kecukupan bukti, dan preferensi pengguna.

Sistem tidak hanya mengalokasikan waktu pada topik terlemah, tetapi juga menjadwalkan pemeliharaan topik yang sudah dikuasai.

## 13. Dashboard and visualization

Dashboard utama menampilkan ringkasan performa, perkembangan nilai, jumlah materi yang dikuasai, topik prioritas, jadwal belajar hari ini, dan review yang jatuh tempo.

Halaman Analytics menyediakan visualisasi berikut.

| Visualisasi | Fungsi |
|---|---|
| Line chart | Perkembangan hasil latihan |
| Mastery heatmap | Pemetaan penguasaan setiap topik |
| Radar chart | Perbandingan dimensi kemampuan |
| Scatter plot | Hubungan kecepatan dan akurasi |
| Bar chart | Frekuensi kategori kesalahan |
| Calendar heatmap | Konsistensi aktivitas belajar |
| Stacked bar chart | Distribusi level penguasaan |
| Target gap chart | Selisih performa dari target |
| Retention chart | Performa setelah jeda belajar |
| Difficulty breakdown | Kemampuan pada berbagai tingkat kesulitan |

Seluruh visualisasi harus mendukung filter berdasarkan rentang tanggal, section, topik, tingkat kesulitan, sumber soal, dan kondisi latihan.

## 14. UI and UX requirements



## 15. Technical architecture

| Layer | Teknologi yang disarankan |
|---|---|
| Framework | Next.js |
| Language | TypeScript |
| Frontend | React |
| Styling | Tailwind CSS |
| UI components | shadcn/ui |
| Database | MongoDB |
| ORM | Prisma |
| Authentication | Auth.js |
| Charts | Recharts |
| Animation | GSAP dan Motion |
| Validation | Zod |
| Deployment | Docker atau Vercel |

Analytics engine dikembangkan sebagai modul terpisah dari UI, dengan fungsi kalkulasi yang deterministik dan dapat diuji.

## 16. Database entities

| Entity | Fungsi |
|---|---|
| User | Profil dan preferensi |
| ExamProfile | Konfigurasi aturan SKD |
| Section | TWK, TIU, TKP |
| Topic | Topik pembelajaran |
| Subtopic | Keterampilan spesifik |
| StudySession | Aktivitas belajar |
| PracticeSession | Data latihan |
| QuestionAttempt | Detail soal individual jika tersedia |
| TryoutSession | Hasil simulasi ujian |
| TryoutSectionResult | Hasil masing-masing section |
| MistakeRecord | Dokumentasi kesalahan |
| MasterySnapshot | Riwayat estimasi penguasaan |
| ReviewSchedule | Jadwal latihan ulang |
| RetentionAssessment | Hasil evaluasi retensi |
| StudyGoal | Target nilai dan pembelajaran |
| Recommendation | Rekomendasi perbaikan |
| Note | Catatan pembelajaran |

Raw practice data harus dipertahankan sebagai sumber utama. MasterySnapshot merupakan data turunan yang dapat dihitung ulang apabila formula berubah.

Setiap data turunan menyimpan versi formula analitik yang digunakan.

## 17. Functional acceptance criteria

- Pengguna dapat menambah topik dan mencatat hasil latihan secara manual.
- Seluruh hasil latihan dapat diedit dan dihapus.
- Dashboard dan statistik diperbarui setelah perubahan data.
- Latihan berbantuan tidak tercampur dengan performa mandiri.
- Data kosong tidak dianggap sebagai skor nol.
- Materi yang dicentang selesai tidak otomatis dianggap dikuasai.
- TKP menggunakan skema penilaian yang sesuai.
- Rekomendasi menunjukkan bukti yang mendasarinya.
- Pengguna dapat menelusuri indikator agregat hingga sesi latihan individual.
- Sistem mendukung ekspor data CSV dan JSON.
- Data pengguna hanya dapat diakses oleh pemilik akun.
- Seluruh formula inti memiliki automated unit tests.

## 18. Development roadmap

### Phase 1 — Core MVP

- Topic management.
- Learning completion tracking.
- Manual practice log.
- Tryout tracker.
- Dashboard.
- Basic accuracy and speed analytics.
- Target management.

### Phase 2 — Diagnostic analytics

- Mastery estimation.
- Evidence strength.
- Difficulty analysis.
- Consistency analytics.
- Mistake journal.
- Mastery heatmap.
- Performance comparison.

### Phase 3 — Adaptive learning

- Recommendation engine.
- Retention assessment.
- Spaced review scheduling.
- Adaptive study planner.
- Exam readiness assessment.

### Phase 4 — Advanced features

- Screenshot-to-data extraction.
- AI-assisted mistake analysis.
- Import hasil tryout.
- Question-level analytics.
- Personalized weekly learning report.

## 19. Product success criteria

Keberhasilan aplikasi diukur dari kemampuannya membantu pengguna menjawab pertanyaan berikut.

- Materi apa yang sudah saya pelajari?
- Materi apa yang benar-benar saya kuasai?
- Mengapa performa saya masih rendah?
- Apakah peningkatan nilai saya konsisten?
- Apakah saya masih mengingat materi sebelumnya?
- Apakah saya cukup cepat dalam mengerjakan soal?
- Topik apa yang perlu saya prioritaskan?
- Seberapa konsisten saya mampu mencapai target SKD?

Prinsip utama produk adalah setiap kesimpulan analitik harus dapat ditelusuri kembali ke data latihan yang mendasarinya.

# Smart Practice Timer & Question-Level Learning Analytics

## 1. Feature overview

Develop an integrated practice timer system that enables users to complete external CPNS SKD practice exercises while automatically recording question-level response times, practice behaviour, accuracy, and time management performance.

The feature must integrate directly with Learning Topics, Practice Log, Tryout Tracker, Study Planner, and the Diagnostic Analytics Engine.

Users must not be required to complete questions inside the application. The application acts as a companion tool for external question banks, books, websites, and practice platforms.

## 2. Timer modes

### 2.1 Pomodoro Mode

Provide a conventional configurable focus timer.

- Custom focus duration.
- Custom short and long break duration.
- Automatic or manual break transition.
- Focus session counter.
- Pause, resume, restart, and stop controls.
- Optional sound notifications.
- Link each focus session to a section, topic, or study task.
- Record actual active study duration.

Pomodoro sessions contribute to learning activity analytics but do not automatically contribute to question-level mastery estimation.

### 2.2 Question Timer Mode

Provide a sequential countdown timer for individual questions.

Users must be able to configure the following.

- Section and topic.
- Number of questions.
- Time allocation per question.
- Practice difficulty.
- Practice source.
- Question familiarity.
- Warning threshold.
- Warning sound.
- Auto-next on timeout.
- Transition delay.
- Optional break after a specified number of questions.

Each question must have its own independent timer.

Unused time from a question must not automatically transfer to the next question in this mode.

### 2.3 Exam Simulation Mode

Provide a shared countdown timer for an entire set of questions.

- Configurable total examination duration.
- Configurable number of questions.
- Manual question navigation.
- Question flagging.
- Ability to revisit previous questions.
- Cumulative response time tracking for each question.
- Remaining overall examination time.
- Automatic termination when examination time expires.

Unused time remains available for subsequent questions.

## 3. Practice session lifecycle

The system must support the following session states.

- Ready
- Running
- Paused
- Transitioning
- Awaiting Evaluation
- Completed
- Abandoned

Starting a session creates a PracticeSession record and initializes the first QuestionAttempt.

Each question must be associated with a unique attempt identifier and sequential question number.

## 4. Question navigation behaviour

### 4.1 Manual Next

When the user selects Next Question, the system must perform the following operations.

1. Record the current question's actual active response time.
2. Save the question attempt with completion reason MANUAL_NEXT.
3. Advance the question index.
4. Reset the question timer to its configured duration.
5. Start the next question automatically.

Manual Next indicates that the user has finished interacting with the question. It does not indicate whether the answer is correct.

### 4.2 Timeout

When the timer reaches zero, the system must save the attempt with completion reason TIMEOUT.

If auto-next is enabled, the system automatically advances to the next question.

If auto-next is disabled, the countdown stops at zero and waits for manual navigation.

A timeout must not automatically be classified as an incorrect answer. Answer correctness is determined separately during evaluation.

### 4.3 Skip Question

Users must be able to skip the current question.

The system records elapsed time and completion reason MANUAL_SKIP.

The skipped question remains available for evaluation or revisiting, depending on the selected timer mode.

### 4.4 Pause and Resume

Pausing a session temporarily suspends active response time accumulation.

The system must record pause events, total pause duration, and pause frequency.

Sessions containing pauses must be distinguishable from uninterrupted timed assessments.

In strict examination mode, pausing can be disabled.

### 4.5 Early termination

Users must be able to terminate an active practice session.

Completed question attempts must be preserved.

Questions that have not been started must remain unattempted rather than being assigned incorrect results.

## 5. Timer warning system

Implement configurable auditory and visual warnings.

- Normal countdown state.
- Warning state when the remaining time reaches the configured threshold.
- Optional warning sound.
- Optional visual pulsing effect.
- Distinct timeout notification.
- Optional transition sound.
- Global mute control.

The default warning threshold is five seconds.

Warnings must trigger only once per threshold per question.

Audio notifications must be enabled through an explicit user interaction.

The application must respect reduced-motion preferences.

## 6. Active practice interface

The practice interface must include the following components.

- Large circular countdown timer.
- Current question number.
- Total question count.
- Question progress navigator.
- Total elapsed practice time.
- Average response time.
- Number of manually completed questions.
- Number of timed-out questions.
- Number of skipped questions.
- Current time allocation.
- Pause and resume controls.
- Skip Question button.
- Next Question button.
- End Session button.

Provide a distraction-free focus mode and responsive compact layout suitable for users who open an external question bank beside the timer.

Support keyboard shortcuts for Next Question, Pause, Resume, and Skip.

Keyboard shortcuts must not interfere with input fields or other standard browser controls.

## 7. Post-session evaluation

After the final question, the session enters Awaiting Evaluation status.

Display a question-level evaluation table containing question number, target duration, actual response time, completion reason, answer outcome, score, error category, and notes.

For TIU and TWK, supported answer outcomes include Correct, Incorrect, Unanswered, and Not Evaluated.

For TKP, users must be able to enter earned points for each question according to the selected exam scoring profile.

Provide two evaluation modes.

### Quick Evaluation

Users enter aggregate correct answers, incorrect answers, unanswered questions, or total earned TKP points.

Question-level timing remains available, but the system must not infer which individual questions were correct or incorrect.

### Detailed Evaluation

Users enter the outcome of each question individually.

Detailed evaluation enables accuracy-specific response-time metrics, speed–accuracy analysis, and question-level error diagnosis.

Sessions can be saved before evaluation is complete.

Pending answer outcomes must be excluded from correctness-based calculations or explicitly presented as incomplete evidence.

## 8. Database requirements

### PracticeSession

Store the following fields.

- id
- userId
- sectionId
- topicId
- examProfileId
- timerMode
- difficulty
- source
- questionFamiliarity
- totalQuestions
- attemptedQuestions
- defaultQuestionTimeMs
- totalTimeLimitMs
- warningThresholdMs
- autoNext
- startedAt
- endedAt
- totalActiveDurationMs
- totalPausedDurationMs
- totalTransitionDurationMs
- evaluationMode
- status
- timerConfiguration
- createdAt
- updatedAt

### QuestionAttempt

Store the following fields.

- id
- practiceSessionId
- questionNumber
- topicId
- subtopicId
- startedAt
- completedAt
- allocatedTimeMs
- activeResponseTimeMs
- pausedDurationMs
- remainingTimeMs
- completionReason
- answerOutcome
- earnedPoints
- maximumPoints
- difficulty
- errorCategory
- confidenceLevel
- notes
- createdAt
- updatedAt

Completion reasons and answer outcomes must be stored as separate fields.

### TimerEvent

Store timing events for reliable reconstruction of active sessions.

- id
- practiceSessionId
- questionAttemptId
- eventType
- timestamp
- eventSequence
- metadata

Supported events include SESSION_START, QUESTION_START, QUESTION_PAUSE, QUESTION_RESUME, QUESTION_TIMEOUT, QUESTION_NEXT, QUESTION_SKIP, QUESTION_REVISIT, SESSION_END, and SESSION_ABORT.

### TopicPerformanceSnapshot

Store derived performance metrics.

- topicId
- assessmentPeriod
- totalEligibleQuestions
- totalEvaluatedQuestions
- accuracy
- averageResponseTime
- medianResponseTime
- averageCorrectResponseTime
- averageIncorrectResponseTime
- fastestCorrectResponseTime
- timeoutRate
- skipRate
- correctAnswersPerMinute
- pointsPerMinute
- speedConsistency
- speedImprovement
- accuracyImprovement
- evidenceStrength
- analyticsVersion

Raw QuestionAttempt and TimerEvent records remain the primary data sources.

Derived metrics must be recalculable.

## 9. Analytics calculation requirements

### Average Response Time

Total active response time divided by the number of attempts with valid timing data.

### Correct Response Time

Total active response time for correct answers divided by the number of correct answers with individually matched timing records.

### Timeout Rate

Number of attempts reaching the configured time limit divided by the number of questions started, multiplied by 100.

### Correct Answers per Minute

Total evaluated correct answers divided by the corresponding active practice duration in minutes.

### Points per Minute

Total earned points divided by the corresponding active practice duration in minutes.

### Speed Improvement Rate

Previous median response time minus recent median response time, divided by previous median response time, multiplied by 100.

Compare only sessions with reasonably comparable topics, difficulty, familiarity, timing rules, and practice conditions.

### Time Budget Utilization

Total active response time divided by the total allocated time for attempted questions, multiplied by 100.

### Speed Consistency

Calculate the standard deviation and distribution of response times from eligible question attempts.

Display the median and interquartile range where sufficient evidence exists.

Do not interpret timed-out response times as the user's actual time required to solve a question. A timeout only establishes that the attempt reached its time limit.

## 10. Adaptive speed training

Implement a configurable speed progression system.

| Level | Default time allocation |
|---|---|
| Concept Building | 90 seconds |
| Fluency Building | 75 seconds |
| Standard Practice | 60 seconds |
| Speed Training | 45 seconds |
| Advanced Speed | 30 seconds |

Time targets must be customizable for individual topics.

The system recommends a shorter time limit when the user demonstrates at least 85% accuracy in three consecutive comparable sessions, with at least 30 questions in total and a timeout rate of no more than 10%.

If accuracy declines substantially after reducing the time limit, recommend returning to the previous level or repeating the current level.

The system must not automatically change the user's selected time limit without explicit approval.

## 11. Diagnostic recommendation rules

| Observed performance | Recommended intervention |
|---|---|
| High accuracy and low response time | Maintenance or increased difficulty |
| High accuracy and long response time | Speed drills |
| Low accuracy and low response time | Accuracy-focused practice |
| Low accuracy and long response time | Conceptual relearning |
| High timeout rate | Adjust time limit and improve fluency |
| Frequent manual skips | Review question recognition and strategy |
| High response-time variability | Structured comparable practice |
| Accuracy decreases after time reduction | Revert to previous speed level |
| Insufficient matched question outcomes | Complete detailed evaluation |

Each recommendation must include supporting metrics and an explanation.

The system must not infer specific cognitive weaknesses exclusively from response-time patterns.

## 12. Timer reliability and persistence

The countdown must use elapsed-time and deadline-based calculations rather than relying on decrementing a counter every second.

The displayed countdown must remain synchronized with recorded timestamps.

Use monotonic timing for active in-page duration measurements where available.

Persist session state locally and synchronize it with the database after each meaningful timer event.

The system must support recovery after browser refresh, temporary connection failure, tab switching, and accidental navigation.

Ensure timer events are idempotent to prevent duplicated attempts.

Resolve races between Manual Next and Timeout so that a question attempt can be completed only once.

Prevent concurrent timer tabs from modifying the same active session without coordination.

Browser background throttling and device sleep must be handled explicitly. If automatic transitions cannot execute reliably while the application is suspended, flag the affected attempts instead of inventing response times.

## 13. Acceptance criteria

- Users can configure a ten-question session with sixty seconds per question.
- The countdown starts independently for each question.
- The warning triggers when five seconds remain under normal active-browser conditions.
- Manual Next immediately records the actual response time.
- Timeout records the configured time limit and advances when enabled.
- Timeout does not automatically assign an incorrect answer.
- Pause duration is excluded from active response time.
- The last question transitions to the evaluation page.
- Users can enter aggregate or individual question results.
- Question-level answer outcomes remain separate from timing completion reasons.
- Completed practice sessions automatically update relevant topic analytics.
- Editing an answer recalculates accuracy and matched response-time metrics.
- Sessions with incomplete evaluation remain identifiable.
- Browser refresh does not duplicate or silently reset an active attempt.
- Timer events remain recoverable after temporary connection failures.
- Users can export session and question-level timing data.
- Automated tests cover timer calculations, state transitions, timeout races, and analytics aggregation.

## 14. Development priority

Phase 1 includes the Question Timer, Pomodoro Timer, warning system, manual navigation, timeout handling, database persistence, and post-session evaluation.

Phase 2 includes question-level analytics, response-time visualizations, speed–accuracy analysis, and historical performance comparisons.

Phase 3 includes adaptive time targets, examination simulation mode, advanced session recovery, and personalized diagnostic recommendations.