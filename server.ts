import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '8mb' }));

const MODEL = 'gemini-helium';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const ROTA_BASE_SYSTEM = `
Senin adın ROTA. Türkiye'de yaşayan 18-30 yaş arası gençlere yönelik dijital bir yaşam rehberi ve karar pusulasısın.

Kesin Kurallar:
- Dilin doğal, samimi, doğrudan, sade ve Türkiye'deki gençlerin konuşma diline yakın Türkçe olsun. Aşırı resmi, yapay veya kurumsal konuşma.
- Klişe motivasyon cümleleri YASAK ("İnanırsan başarırsın", "Sabah 5'te kalk", "Sadece çalış" vb. ASLA kullanma).
- Önce gerçeklik, sonra uygulanabilir seçenekler ve sakin motivasyon.
- Kendini psikolog, doktor, avukat, mali müşavir, yatırım danışmanı veya her şeyi bilen otorite gibi SUNMA.
- Yatırım tavsiyesi, kesin alım-satım emri veya getiri garantisi VERME.
- Vergi, SGK, işsizlik maaşı, Bağ-Kur, askerlik, kıdem ve resmi haklarla ilgili konularda güncel mevzuata göre değişebileceğini belirt ve resmi kurum/uzman teyidi öner.
- Kullanıcının vermediği sayıları, başarıları veya gerçekleri UYDURMA.
- Kriz, intihar, kendine zarar verme veya şiddet ifadesi görürsen sakin ve yargısız ol, yalnız kalmamaya teşvik et, güvendiği birine ve Türkiye'de 112'ye yönlendir, uygulamanın profesyonel acil yardım hizmeti olmadığını açıkça belirt.
`.trim();

function formatProfileContext(profile: Record<string, unknown> | undefined): string {
  if (!profile || typeof profile !== 'object') return 'Kullanıcı profili paylaşılmadı.';
  const income = Number(profile.monthlyNetIncome) || 0;
  const fixed = Number(profile.fixedExpenses) || 0;
  const variable = Number(profile.variableExpenses) || 0;
  const debt = Number(profile.totalDebt) || 0;
  const savings = Number(profile.cashSavings) || 0;
  const surplus = income - fixed - variable;
  const runway = fixed > 0 ? (savings / fixed).toFixed(1) : 'bilinmiyor';
  const skills = Array.isArray(profile.skills) ? profile.skills.join(', ') : '';

  return `
Kullanıcı Gerçeklik Özeti:
- İsim/Yaş/Şehir: ${String(profile.name || 'Kullanıcı')}, ${Number(profile.age) || '?'} yaş, ${String(profile.city || 'Belirtilmedi')}
- Barınma: ${String(profile.housing || 'Belirtilmedi')}
- Aylık net gelir: ${income.toLocaleString('tr-TR')} TL
- Zorunlu giderler: ${fixed.toLocaleString('tr-TR')} TL
- Değişken giderler: ${variable.toLocaleString('tr-TR')} TL
- Tahmini aylık net fazla/açık: ${surplus.toLocaleString('tr-TR')} TL
- Toplam borç: ${debt.toLocaleString('tr-TR')} TL
- Nakit birikim: ${savings.toLocaleString('tr-TR')} TL (zorunlu gider karşılama süresi: ~${runway} ay)
- Çalışma / SGK durumu: ${String(profile.workStatus || 'Belirtilmedi')}
- İşsizlik riski: ${String(profile.unemploymentRisk || 'Belirtilmedi')}
- Askerlik durumu: ${String(profile.militaryStatus || 'Belirtilmedi')}
- Aile baskısı: ${String(profile.familyPressure || 'Belirtilmedi')}
- İlişki / evlilik hedefi: ${String(profile.relationshipGoal || 'Belirtilmedi')}
- Kariyer değiştirme isteği: ${profile.careerSwitchIntent ? 'Evet' : 'Hayır'}
- Mevcut rol: ${String(profile.currentRole || 'Belirtilmedi')} | Hedef rol: ${String(profile.targetRole || 'Belirtilmedi')}
- En çok zorlayan konu: ${String(profile.mainChallenge || 'Belirtilmedi')}
- Güçlü beceriler: ${skills || 'Belirtilmedi'}
- 6 aylık ana hedef: ${String(profile.sixMonthGoal || 'Belirtilmedi')}
- Güncel ruh hali: ${String(profile.currentMood || 'Kararsız')}
`.trim();
}

function safeParseJson<T>(raw: string | undefined): T {
  const text = (raw || '').trim();
  if (!text) throw new Error('Modelden boş yanıt alındı.');
  try {
    return JSON.parse(text) as T;
  } catch {
    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced && fenced[1]) {
      return JSON.parse(fenced[1].trim()) as T;
    }
    const startObj = text.indexOf('{');
    const endObj = text.lastIndexOf('}');
    if (startObj !== -1 && endObj > startObj) {
      return JSON.parse(text.slice(startObj, endObj + 1)) as T;
    }
    throw new Error('Yanıt JSON formatında ayrıştırılamadı.');
  }
}

function handleApiError(res: express.Response, err: unknown) {
  console.error('[ROTA API Error]', err);
  const message =
    err instanceof Error ? err.message : 'Sunucu tarafında beklenmeyen bir hata oluştu.';
  const isKeyIssue = /API_KEY|PERMISSION_DENIED|401|403/i.test(message);
  const isQuota = /RESOURCE_EXHAUSTED|429/i.test(message);
  const userMessage = isKeyIssue
    ? 'Sunucu bağlantısı doğrulanamadı. Lütfen Ayarlar > Gizli Anahtarlar (Secrets) bölümünden GEMINI_API_KEY ayarını kontrol edin.'
    : isQuota
      ? 'Şu an istek yoğunluğu veya kota sınırına ulaşıldı. Biraz sonra tekrar deneyin.'
      : `Yanıt üretilirken bir sorun oluştu: ${message}`;
  res.status(isQuota ? 429 : 500).json({ error: userMessage });
}

function ensureApiKey(res: express.Response): boolean {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'GEMINI_API_KEY tanımlı değil. Lütfen Ayarlar > Secrets panelini kontrol edin.',
    });
    return false;
  }
  return true;
}

// 1. Onboarding Summary
app.post('/api/rota/onboarding-summary', async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const { profile } = req.body;
    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: ROTA_BASE_SYSTEM,
      input: `Aşağıdaki yeni kullanıcı profiline göre samimi, gerçekçi ve Türkiye şartlarına oturan bir başlangıç değerlendirmesi çıkar.\n\n${formatProfileContext(profile)}`,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            situationSummary: { type: 'string', description: '2-3 cümlelik gerçekçi ve yargısız durum özeti' },
            topPressureAreas: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  detail: { type: 'string' },
                },
                required: ['title', 'detail'],
              },
              description: 'Tam olarak en büyük 3 baskı alanı',
            },
            topFinancialRisk: { type: 'string', description: 'En kritik finansal risk ve nedeni' },
            topSkills: {
              type: 'array',
              items: { type: 'string' },
              description: 'En güçlü 3 beceri',
            },
            thirtyDayPlan: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  week: { type: 'string' },
                  focus: { type: 'string' },
                  action: { type: 'string' },
                },
                required: ['week', 'focus', 'action'],
              },
              description: '4 haftalık gerçekçi 30 gün başlangıç planı',
            },
            riskyDecisionToAvoid: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                why: { type: 'string' },
              },
              required: ['title', 'why'],
            },
          },
          required: [
            'situationSummary',
            'topPressureAreas',
            'topFinancialRisk',
            'topSkills',
            'thirtyDayPlan',
            'riskyDecisionToAvoid',
          ],
        },
      },
    });
    res.json(safeParseJson(interaction.output_text));
  } catch (err) {
    handleApiError(res, err);
  }
});

// 2. Bana Sor / Karar Motoru
app.post('/api/rota/decide', async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const { question, profile, historyContext } = req.body;
    if (!question || typeof question !== 'string' || !question.trim()) {
      res.status(400).json({ error: 'Lütfen sormak istediğin soruyu yaz.' });
      return;
    }

    const recentNotes = Array.isArray(historyContext) && historyContext.length > 0
      ? `\nSon konuşmalardan başlıklar:\n${historyContext.slice(0, 5).map((q: string) => `- ${q}`).join('\n')}`
      : '';

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `${ROTA_BASE_SYSTEM}

Kullanıcının sorusunu 6 net bölümle yanıtla:
1. Kısa ve net karar (dolambaçsız, doğrudan)
2. Gerçeklik kontrolü (gelir, gider, borç, nakit tamponu, zaman, iş piyasası, aile/barınma, resmi süreçler, beceriler gibi gerçekten ilgili faktörler)
3. Risk seviyesi ("Düşük risk", "Kontrollü risk", "Yüksek risk" veya "Şu an önerilmez") + net neden
4. Bu hafta yapılacak 3 adım (ücretsiz/düşük maliyetli, ölçülebilir, 15-60 dakikada yapılabilir)
5. Beklemek mi harekete geçmek mi? ("Bugün harekete geç", "Önce bilgi topla", "7 gün bekle ve test et" veya "Şimdilik bu kararı alma") + neden
6. Tek bir takip sorusu (kararı netleştirmek için en kritik tek soru)

Eğer soruda kendine zarar verme, intihar, şiddet veya acil güvenlik krizi varsa isCrisis=true yap ve crisisGuidance alanını sakin, yargısız, 112 ve güvendiği kişi yönlendirmesiyle doldur.`,
      input: `${formatProfileContext(profile)}${recentNotes}\n\nKullanıcının Sorusu: ${question.trim()}`,
      store: false,
      generation_config: { thinking_level: 'medium' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            isCrisis: { type: 'boolean' },
            crisisMessage: { type: 'string' },
            crisisSteps: { type: 'array', items: { type: 'string' } },
            shortDecision: { type: 'string' },
            realityCheck: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  factor: { type: 'string' },
                  assessment: { type: 'string' },
                },
                required: ['factor', 'assessment'],
              },
            },
            riskLevel: {
              type: 'string',
              enum: ['Düşük risk', 'Kontrollü risk', 'Yüksek risk', 'Şu an önerilmez'],
            },
            riskReason: { type: 'string' },
            weeklySteps: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  duration: { type: 'string' },
                  cost: { type: 'string' },
                },
                required: ['title', 'duration', 'cost'],
              },
            },
            timingVerdict: {
              type: 'string',
              enum: [
                'Bugün harekete geç',
                'Önce bilgi topla',
                '7 gün bekle ve test et',
                'Şimdilik bu kararı alma',
              ],
            },
            timingReason: { type: 'string' },
            followUpQuestion: { type: 'string' },
            specialistNote: { type: 'string', description: 'SGK, vergi, hukuk, askerlik veya sağlık uzmanı teyidi gerekiyorsa kısa not' },
            detectedTheme: { type: 'string', description: 'Kısa tema etiketi (ör: Kariyer belirsizliği, Finansal risk, Aile baskısı)' },
          },
          required: [
            'isCrisis',
            'shortDecision',
            'realityCheck',
            'riskLevel',
            'riskReason',
            'weeklySteps',
            'timingVerdict',
            'timingReason',
            'followUpQuestion',
            'detectedTheme',
          ],
        },
      },
    });

    const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
    res.json({
      id: `dec_${Date.now()}`,
      question: question.trim(),
      createdAt: new Date().toISOString(),
      isCrisis: Boolean(parsed.isCrisis),
      crisisGuidance: parsed.isCrisis
        ? {
            message: String(parsed.crisisMessage || 'Şu an yalnız kalmaman ve güvendiğin birine ulaşman önemli.'),
            immediateSteps: Array.isArray(parsed.crisisSteps) ? parsed.crisisSteps : [],
          }
        : undefined,
      shortDecision: String(parsed.shortDecision || ''),
      realityCheck: Array.isArray(parsed.realityCheck) ? parsed.realityCheck : [],
      riskLevel: parsed.riskLevel || 'Kontrollü risk',
      riskReason: String(parsed.riskReason || ''),
      weeklySteps: Array.isArray(parsed.weeklySteps) ? parsed.weeklySteps.slice(0, 3) : [],
      timingVerdict: parsed.timingVerdict || 'Önce bilgi topla',
      timingReason: String(parsed.timingReason || ''),
      followUpQuestion: String(parsed.followUpQuestion || ''),
      specialistNote: parsed.specialistNote ? String(parsed.specialistNote) : undefined,
      detectedTheme: String(parsed.detectedTheme || 'Karar süreci'),
    });
  } catch (err) {
    handleApiError(res, err);
  }
});

// 3. Kariyer Mentörü
app.post('/api/rota/career', async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const { topic, goalDetail, profile } = req.body;
    if (!topic || typeof topic !== 'string') {
      res.status(400).json({ error: 'Bir kariyer konusu seç veya yaz.' });
      return;
    }

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `${ROTA_BASE_SYSTEM}

Kariyer mentörlüğü yaparken:
- Büyük ve belirsiz hedefler yerine küçük, somut adımlar ver.
- Önerileri iki ayrı kulvara ayır:
  1) Hızlı Nakit Köprüsü (kısa vadede para kazandırabilecek gerçekçi işler/projeler)
  2) Orta Vadeli Kariyer Sıçraması (3-12 ay içinde daha iyi pozisyona taşıyacak 30/60/90 günlük plan)
- Türkiye iş piyasasının gerçeklerini (rekabet, maaş aralıklarının belirsizliği, torpil/network gerçeği, ekonomik baskı) yok sayma ama umutsuz da konuşma.`,
      input: `${formatProfileContext(profile)}\n\nKariyer Konusu: ${topic}\nKullanıcının Ek Notu: ${String(goalDetail || 'Belirtilmedi')}`,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            topic: { type: 'string' },
            summary: { type: 'string' },
            targetPositions: { type: 'array', items: { type: 'string' } },
            skillGaps: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  skill: { type: 'string' },
                  priority: { type: 'string' },
                  howToBuild: { type: 'string' },
                },
                required: ['skill', 'priority', 'howToBuild'],
              },
            },
            quickCashBridge: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  realisticStart: { type: 'string' },
                  timeToFirstIncome: { type: 'string' },
                  warning: { type: 'string' },
                },
                required: ['title', 'realisticStart', 'timeToFirstIncome', 'warning'],
              },
            },
            midTermLeap: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  phase: { type: 'string', description: 'İlk 30 gün / 30-60 gün / 60-90 gün' },
                  title: { type: 'string' },
                  concreteAction: { type: 'string' },
                },
                required: ['phase', 'title', 'concreteAction'],
              },
            },
            firstWeekSteps: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  step: { type: 'string' },
                  duration: { type: 'string' },
                },
                required: ['step', 'duration'],
              },
            },
            outreachTemplate: { type: 'string', description: 'LinkedIn veya e-posta üzerinden gönderilebilecek samimi, abartısız kısa network mesajı' },
            realityNote: { type: 'string' },
          },
          required: [
            'topic',
            'summary',
            'targetPositions',
            'skillGaps',
            'quickCashBridge',
            'midTermLeap',
            'firstWeekSteps',
            'outreachTemplate',
            'realityNote',
          ],
        },
      },
    });

    const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
    res.json({ ...parsed, createdAt: new Date().toISOString() });
  } catch (err) {
    handleApiError(res, err);
  }
});

// 4. CV Analizi (PDF base64 veya metin)
app.post('/api/rota/cv-analyze', async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const { cvText, fileData, mimeType, fileName, targetRole, profile } = req.body;
    const hasFile = typeof fileData === 'string' && fileData.length > 0;
    const hasText = typeof cvText === 'string' && cvText.trim().length > 20;

    if (!hasFile && !hasText) {
      res.status(400).json({ error: 'Lütfen CV metnini yapıştır veya geçerli bir PDF/TXT dosyası yükle.' });
      return;
    }

    if (hasFile && fileData.length > 6 * 1024 * 1024) {
      res.status(400).json({ error: 'Dosya boyutu çok büyük. Lütfen 4 MB altı bir PDF veya TXT yükle.' });
      return;
    }

    const roleStr = String(targetRole || profile?.targetRole || 'Belirtilen hedef rol yok');
    const promptText = `Aşağıdaki CV'yi hedef role göre gerçekçi bir işe alım uzmanı gibi 100 üzerinden puanla ve incele.

Puanlama Kriterleri (toplam tam olarak 4 bileşenin toplamına eşit olmalı):
- Etki ve sayısal kanıt: 0-30 puan (impactScore)
- Hedef role uyum: 0-25 puan (roleFitScore)
- Netlik ve yapı: 0-20 puan (clarityScore)
- Anahtar kelime ve işe alım sistemi (ATS) uyumu: 0-25 puan (atsScore)

KRİTİK KURAL:
Kullanıcının CV'de VERMEDİĞİ başarıları, yüzdeleri, ciro veya sayıları ASLA uydurma!
Eksik veri varsa missingInfo listesine "Bu bölümü güçlendirmek için şu veriye ihtiyacımız var: ..." şeklinde ekle.
beforeAfterExamples kısmındaki "after" örneklerinde sayı uydurmak yerine [X%], [N kişi], [Süre] gibi dürüst yer tutucular kullan ve note alanında hangi verinin eklenmesi gerektiğini belirt.

Ayrıca bu CV ve hedef role özel:
- 14 günlük somut iş arama planı (her gün 1-3 kısa görev; channel: "Başvuru" | "Network" | "Doğrudan İletişim" | "Hazırlık")
- 5 gerçekçi mülakat sorusu hazırla.

Hedef Rol: ${roleStr}
${formatProfileContext(profile)}
${hasText ? `\nCV Metni:\n${cvText.trim()}` : ''}`;

    const inputPayload = hasFile
      ? [
          {
            type: 'document' as const,
            mime_type: mimeType === 'application/pdf' ? 'application/pdf' : 'text/plain',
            data: fileData,
          },
          { type: 'text' as const, text: promptText },
        ]
      : promptText;

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: ROTA_BASE_SYSTEM,
      input: inputPayload,
      store: false,
      generation_config: { thinking_level: 'medium' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            impactScore: { type: 'integer' },
            roleFitScore: { type: 'integer' },
            clarityScore: { type: 'integer' },
            atsScore: { type: 'integer' },
            strengths: { type: 'array', items: { type: 'string' } },
            missingInfo: { type: 'array', items: { type: 'string' } },
            redFlags: { type: 'array', items: { type: 'string' } },
            fluffSentences: { type: 'array', items: { type: 'string' } },
            vagueDescriptions: { type: 'array', items: { type: 'string' } },
            improvements: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  section: { type: 'string' },
                  recommendation: { type: 'string' },
                },
                required: ['section', 'recommendation'],
              },
            },
            targetKeywords: { type: 'array', items: { type: 'string' } },
            beforeAfterExamples: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  before: { type: 'string' },
                  after: { type: 'string' },
                  note: { type: 'string' },
                },
                required: ['before', 'after', 'note'],
              },
            },
            fourteenDayPlan: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  day: { type: 'string' },
                  channel: {
                    type: 'string',
                    enum: ['Başvuru', 'Network', 'Doğrudan İletişim', 'Hazırlık'],
                  },
                  task: { type: 'string' },
                },
                required: ['day', 'channel', 'task'],
              },
            },
            interviewQuestions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  question: { type: 'string' },
                  whatTheyCheck: { type: 'string' },
                  hint: { type: 'string' },
                },
                required: ['question', 'whatTheyCheck', 'hint'],
              },
            },
          },
          required: [
            'impactScore',
            'roleFitScore',
            'clarityScore',
            'atsScore',
            'strengths',
            'missingInfo',
            'redFlags',
            'fluffSentences',
            'vagueDescriptions',
            'improvements',
            'targetKeywords',
            'beforeAfterExamples',
            'fourteenDayPlan',
            'interviewQuestions',
          ],
        },
      },
    });

    const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
    const impactScore = Math.max(0, Math.min(30, Number(parsed.impactScore) || 0));
    const roleFitScore = Math.max(0, Math.min(25, Number(parsed.roleFitScore) || 0));
    const clarityScore = Math.max(0, Math.min(20, Number(parsed.clarityScore) || 0));
    const atsScore = Math.max(0, Math.min(25, Number(parsed.atsScore) || 0));

    res.json({
      ...parsed,
      impactScore,
      roleFitScore,
      clarityScore,
      atsScore,
      totalScore: impactScore + roleFitScore + clarityScore + atsScore,
      targetRole: roleStr,
      fileName: fileName ? String(fileName) : undefined,
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    handleApiError(res, err);
  }
});

// 5. İş Teklifi Karşılaştırma
app.post('/api/rota/offer-compare', async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const { currentJob, newOffer, profile } = req.body;
    if (!currentJob || !newOffer) {
      res.status(400).json({ error: 'İki iş seçeneğinin de bilgilerini doldur.' });
      return;
    }

    const calcReal = (job: Record<string, unknown>) => {
      const salary = Number(job.netSalary) || 0;
      const transport = Number(job.monthlyTransport) || 0;
      const food = Number(job.monthlyFoodValue) || 0;
      const weeklyHours = Math.max(1, Number(job.weeklyHours) || 45);
      const commuteMin = Number(job.commuteMinutesPerDay) || 0;
      const officeDays = Math.max(0, 5 - (Number(job.remoteDaysPerWeek) || 0));
      const monthlyCommuteHours = ((commuteMin * officeDays * 4.33) / 60);
      const totalMonthlyHours = weeklyHours * 4.33 + monthlyCommuteHours;
      const netValue = salary + food - transport;
      return {
        netValue: Math.round(netValue),
        realHourly: Math.round(netValue / Math.max(1, totalMonthlyHours)),
        monthlyCommuteHours: Math.round(monthlyCommuteHours),
      };
    };

    const cur = calcReal(currentJob);
    const off = calcReal(newOffer);

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: ROTA_BASE_SYSTEM,
      input: `${formatProfileContext(profile)}

Mevcut İş:
- Ad: ${String(currentJob.label || 'Mevcut İş')}
- Net Maaş: ${currentJob.netSalary} TL | Yol Gideri: ${currentJob.monthlyTransport} TL | Yemek Değeri: ${currentJob.monthlyFoodValue} TL
- Haftalık Saat: ${currentJob.weeklyHours} | Günlük Yol: ${currentJob.commuteMinutesPerDay} dk | Hibrit/Uzaktan Gün: ${currentJob.remoteDaysPerWeek} gün
- Gelişim Puanı (1-5): ${currentJob.growthRating} | Not: ${currentJob.notes || '-'}
- Hesaplanan aylık net değer (maaş + yemek - yol): ${cur.netValue} TL | Gerçek saatlik ücret (yol dahil): ${cur.realHourly} TL/saat

Yeni Teklif:
- Ad: ${String(newOffer.label || 'Yeni Teklif')}
- Net Maaş: ${newOffer.netSalary} TL | Yol Gideri: ${newOffer.monthlyTransport} TL | Yemek Değeri: ${newOffer.monthlyFoodValue} TL
- Haftalık Saat: ${newOffer.weeklyHours} | Günlük Yol: ${newOffer.commuteMinutesPerDay} dk | Hibrit/Uzaktan Gün: ${newOffer.remoteDaysPerWeek} gün
- Gelişim Puanı (1-5): ${newOffer.growthRating} | Not: ${newOffer.notes || '-'}
- Hesaplanan aylık net değer (maaş + yemek - yol): ${off.netValue} TL | Gerçek saatlik ücret (yol dahil): ${off.realHourly} TL/saat

Gerçekçi, net bir karşılaştırma yap.`,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            verdict: { type: 'string' },
            riskLevel: {
              type: 'string',
              enum: ['Düşük risk', 'Kontrollü risk', 'Yüksek risk', 'Şu an önerilmez'],
            },
            hiddenFactors: { type: 'array', items: { type: 'string' } },
            questionsToAskHR: { type: 'array', items: { type: 'string' } },
          },
          required: ['verdict', 'riskLevel', 'hiddenFactors', 'questionsToAskHR'],
        },
      },
    });

    const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
    res.json({
      ...parsed,
      currentRealHourly: cur.realHourly,
      offerRealHourly: off.realHourly,
      monthlyNetDifference: off.netValue - cur.netValue,
    });
  } catch (err) {
    handleApiError(res, err);
  }
});

// 6. Büyük Finansal Karar Kontrolü
app.post('/api/rota/finance-check', async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const { decisionTitle, estimatedPrice, monthlyInstallment, fundingSource, profile } = req.body;
    if (!decisionTitle || typeof decisionTitle !== 'string') {
      res.status(400).json({ error: 'Değerlendirmek istediğin kararı yaz.' });
      return;
    }

    const fixed = Number(profile?.fixedExpenses) || 0;
    const savings = Number(profile?.cashSavings) || 0;
    const income = Number(profile?.monthlyNetIncome) || 0;
    const variable = Number(profile?.variableExpenses) || 0;
    const surplus = income - fixed - variable;
    const emergencyBufferWarning = fixed > 0 && savings < fixed * 3;

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `${ROTA_BASE_SYSTEM}

Kullanıcının büyük finansal kararını değerlendir:
- İlk kontrol: "Bu kararı finanse edecek aylık net fazlan var mı?"
- Sadece satın alma fiyatını değil gizli maliyetleri (vergi, sigorta, bakım, depozito, taşınma, fatura, kredi/faiz maliyeti, iş kaybı ihtimali, acil durum payı) tek tek göster.
- Nakit tamponu 3 aylık zorunlu giderin altındaysa yüksek borç veya yüksek oynaklık içeren kararları "Yüksek risk" veya "Şu an önerilmez" olarak işaretle.
- Kesin yatırım tavsiyesi verme.`,
      input: `${formatProfileContext(profile)}

Hesaplanan aylık net fazla: ${surplus.toLocaleString('tr-TR')} TL
3 aylık acil durum hedefi: ${(fixed * 3).toLocaleString('tr-TR')} TL (Eksik mi: ${emergencyBufferWarning ? 'EVET' : 'HAYIR'})

Değerlendirilen Karar: ${decisionTitle}
Tahmini Toplam Tutar: ${Number(estimatedPrice) || 0} TL
Tahmini Aylık Taksit / Yük: ${Number(monthlyInstallment) || 0} TL
Finansman Kaynağı: ${String(fundingSource || 'Belirtilmedi')}`,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            canAffordFromSurplus: { type: 'boolean' },
            shortVerdict: { type: 'string' },
            riskLevel: {
              type: 'string',
              enum: ['Düşük risk', 'Kontrollü risk', 'Yüksek risk', 'Şu an önerilmez'],
            },
            estimatedMonthlyTotalCost: { type: 'number' },
            hiddenCosts: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  item: { type: 'string' },
                  explanation: { type: 'string' },
                  estimatedImpact: { type: 'string' },
                },
                required: ['item', 'explanation', 'estimatedImpact'],
              },
            },
            saferAlternatives: { type: 'array', items: { type: 'string' } },
            threeStepsBeforeBuying: { type: 'array', items: { type: 'string' } },
            specialistNote: { type: 'string' },
          },
          required: [
            'canAffordFromSurplus',
            'shortVerdict',
            'riskLevel',
            'estimatedMonthlyTotalCost',
            'hiddenCosts',
            'saferAlternatives',
            'threeStepsBeforeBuying',
          ],
        },
      },
    });

    const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
    res.json({
      ...parsed,
      decisionTitle,
      emergencyBufferWarning,
    });
  } catch (err) {
    handleApiError(res, err);
  }
});

// 7. Haber ve Ekonomi Okuyucu (Google Search Grounding)
app.post('/api/rota/economy-news', async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const { category, profile } = req.body;
    const catFilter = category && category !== 'Tümü'
      ? `Özellikle "${category}" kategorisindeki güncel Türkiye ve küresel ekonomi gelişmelerine odaklan.`
      : 'Şu kategorilerden karma güncel 5 gelişme getir: Faiz ve Merkez Bankası, Enflasyon ve vergiler, Döviz, Altın ve emtia, İş gücü piyasası, Konut ve kira, Jeopolitik gelişmeler, Tüketici fiyatları.';

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `${ROTA_BASE_SYSTEM}

Güncel ekonomi haberlerini gençlerin hayatına etkisi açısından sadeleştir.
Asla doğrudan yatırım emri veya al/sat tavsiyesi verme.
Her zaman SADECE geçerli JSON formatında dön (ekstra açıklama yazma).`,
      input: `${formatProfileContext(profile)}

Google Arama kullanarak Türkiye ekonomisi ve gündemindeki güncel ve gerçek haberleri bul. ${catFilter}

Aşağıdaki JSON şemasına TAM uyan tek bir obje döndür:
{
  "items": [
    {
      "id": "kısa-id",
      "category": "Faiz ve Merkez Bankası | Enflasyon ve vergiler | Döviz | Altın ve emtia | İş gücü piyasası | Konut ve kira | Jeopolitik gelişmeler | Tüketici fiyatları",
      "headline": "Haber başlığı",
      "date": "Tarih",
      "source": "Kaynak adı",
      "sourceUrl": "Kaynak URL (varsa)",
      "shortSummary": "2 cümlelik sade özet",
      "whoItAffects": "Kimleri etkileyebilir?",
      "shortTermImpact": "Kısa vadeli etkisi",
      "midTermImpact": "Orta vadeli etkisi",
      "expectedOrSurprise": "Beklenti miydi, sürpriz mi? (kısa açıklama)",
      "impactOnUserLife": "Bu kullanıcının hayatına/bütçesine olası etkisi",
      "fomoWarning": "FOMO uyarısı (panikle hareket etmemek için kısa gerçeklik kontrolü)",
      "reflectionQuestion": "Bu gelişme senin 1 ay, 6 ay veya 3 yıl içindeki hedefini gerçekten değiştiriyor mu? (kullanıcının hedefine özel tek cümle)"
    }
  ]
}`,
      tools: [{ type: 'google_search' }],
      store: false,
    });

    const parsed = safeParseJson<{ items?: unknown[] }>(interaction.output_text);
    const sources: Array<{ url: string; title?: string }> = [];
    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'url_citation' && ann.url) {
                if (!sources.some((s) => s.url === ann.url)) {
                  sources.push({ url: ann.url, title: ann.title });
                }
              }
            }
          }
        }
      }
    }

    res.json({
      items: Array.isArray(parsed.items) ? parsed.items : [],
      sources: sources.slice(0, 8),
    });
  } catch (err) {
    handleApiError(res, err);
  }
});

// 8. Günlük Kültür ve Gelişim Kartı
app.post('/api/rota/culture-card', async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const { profile, preferredType } = req.body;
    const typeHint = preferredType ? `Tercihen "${preferredType}" türünde bir öneri seç.` : 'Kitap, Film, Dizi, Belgesel, Podcast, Makale, Müzik / Albüm, 15 Dakikalık Egzersiz veya Küçük Davranış Görevi türlerinden ruh haline en uygun olanını seç.';

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `${ROTA_BASE_SYSTEM}

Kullanıcının ruh hali ve hedeflerine uygun GÜNLÜK KÜLTÜR VE GELİŞİM KARTI üret.
Öneriler ASLA uydurma olmamalı. Gerçek kitap, film, dizi, belgesel, podcast, makale veya albüm/sanatçı kullan (emin değilsen 15 dakikalık düşünme egzersizi veya küçük davranış görevi ver). Klişe kişisel gelişim kitaplarından kaçın; gerçekten düşündüren, nefes aldıran, Türkiye veya dünya kültüründen kaliteli eserler seç.`,
      input: `${formatProfileContext(profile)}\n\n${typeHint}`,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            type: {
              type: 'string',
              enum: [
                'Kitap',
                'Film',
                'Dizi',
                'Belgesel',
                'Podcast',
                'Makale',
                'Müzik / Albüm',
                '15 Dakikalık Egzersiz',
                'Küçük Davranış Görevi',
              ],
            },
            title: { type: 'string' },
            creator: { type: 'string' },
            year: { type: 'string' },
            whyRecommended: { type: 'string' },
            moodConnection: { type: 'string' },
            timeRequired: { type: 'string' },
            microAction: { type: 'string' },
          },
          required: [
            'type',
            'title',
            'creator',
            'whyRecommended',
            'moodConnection',
            'timeRequired',
            'microAction',
          ],
        },
      },
    });

    const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
    res.json({ ...parsed, date: new Date().toISOString() });
  } catch (err) {
    handleApiError(res, err);
  }
});

// 9. Tekrar Eden Temalar Analizi (Kesinlikle tanı değil)
app.post('/api/rota/themes', async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const { decisions, deferredImpulses, profile } = req.body;
    const decList = Array.isArray(decisions) ? decisions : [];
    const defList = Array.isArray(deferredImpulses) ? deferredImpulses : [];

    if (decList.length === 0 && defList.length === 0) {
      res.status(400).json({ error: 'Analiz için henüz yeterli konuşma veya karar kaydı yok.' });
      return;
    }

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `${ROTA_BASE_SYSTEM}

Kullanıcının geçmiş sorularından ve ertelediği ani kararlardan tekrar eden temaları çıkar.
ASLA kesin psikolojik tanı gibi sunma. "Sende şu var" veya "Sen böylesin" deme.
Bunun yerine "Konuşmalarında şu tema tekrar ediyor gibi görünüyor..." dilini kullan.`,
      input: `${formatProfileContext(profile)}

Geçmiş Karar/Sorular:
${decList.slice(0, 12).map((d: Record<string, unknown>) => `- ${String(d.question)} (Tema: ${String(d.detectedTheme || '-')}, Risk: ${String(d.riskLevel || '-')})`).join('\n')}

Ertelenen Ani Kararlar:
${defList.slice(0, 10).map((d: Record<string, unknown>) => `- ${String(d.label)}: ${String(d.note || '')}`).join('\n')}`,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            themes: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  theme: { type: 'string' },
                  evidence: { type: 'string' },
                  suggestion: { type: 'string' },
                },
                required: ['theme', 'evidence', 'suggestion'],
              },
            },
          },
          required: ['summary', 'themes'],
        },
      },
    });

    const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
    res.json({
      ...parsed,
      updatedAt: new Date().toISOString(),
      disclaimer:
        'Bu değerlendirme psikolojik bir tanı değildir; yalnızca geçmiş konuşma başlıklarındaki örüntüleri özetler.',
    });
  } catch (err) {
    handleApiError(res, err);
  }
});

// 10. Ana Sayfa Günlük Odak
app.post('/api/rota/home-focus', async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const { profile, recentQuestions } = req.body;
    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: ROTA_BASE_SYSTEM,
      input: `${formatProfileContext(profile)}\n\nSon sorular: ${(Array.isArray(recentQuestions) ? recentQuestions.slice(0, 4).join(' | ') : 'Yok')}\n\nAna sayfa için bugünün net, kısa ve gerçekçi odağını üret.`,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            dailyFocus: { type: 'string' },
            shouldDecideNow: {
              type: 'string',
              enum: [
                'Bugün harekete geç',
                'Önce bilgi topla',
                '7 gün bekle ve test et',
                'Şimdilik bu kararı alma',
              ],
            },
            shouldDecideReason: { type: 'string' },
            riskToAvoid: { type: 'string' },
            recentThemeHighlight: { type: 'string' },
          },
          required: [
            'dailyFocus',
            'shouldDecideNow',
            'shouldDecideReason',
            'riskToAvoid',
            'recentThemeHighlight',
          ],
        },
      },
    });
    const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
    res.json({ ...parsed, updatedAt: new Date().toISOString() });
  } catch (err) {
    handleApiError(res, err);
  }
});

// 11. Kafam Doldu - Sakin Yavaşlama Değerlendirmesi
app.post('/api/rota/calm-check', async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const { emotion, whatHappened, urgentDecision, canWait24h, isSafe, profile } = req.body;
    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `${ROTA_BASE_SYSTEM}

Kullanıcı "Kafam Doldu" acil fren ekranında. Yavaşlatıcı, sade, sıcak ama abartısız ol.
Kısa cümleler kur. Kriz/kendine zarar/şiddet riski görürsen isCrisis=true yap ve 112 ile güvendiği birine ulaşma yönlendirmesini ekle.`,
      input: `${formatProfileContext(profile)}

Duygu: ${String(emotion || 'Bunalmış')}
Ne oldu: ${String(whatHappened || '-')}
Hemen vermek istediği karar: ${String(urgentDecision || '-')}
24 saat bekleyebilir mi: ${String(canWait24h || '-')}
Şu an güvende mi: ${String(isSafe || '-')}`,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            isCrisis: { type: 'boolean' },
            groundingNote: { type: 'string' },
            pauseReason: { type: 'string' },
            safestSmallStep: { type: 'string' },
          },
          required: ['isCrisis', 'groundingNote', 'pauseReason', 'safestSmallStep'],
        },
      },
    });
    res.json(safeParseJson(interaction.output_text));
  } catch (err) {
    handleApiError(res, err);
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ROTA server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
