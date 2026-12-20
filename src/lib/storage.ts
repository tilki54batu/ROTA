import type { RotaState, UserProfile } from '../types/rota';

const STORAGE_KEY = 'rota_app_state_v1';

export const EMPTY_PROFILE: UserProfile = {
  name: '',
  age: 24,
  city: 'İstanbul',
  housing: 'Kira',
  monthlyNetIncome: 0,
  fixedExpenses: 0,
  variableExpenses: 0,
  totalDebt: 0,
  cashSavings: 0,
  unemploymentRisk: 'Orta',
  militaryStatus: 'Tecilli',
  workStatus: 'SGK tam zamanlı',
  familyPressure: 'Hafif',
  relationshipGoal: 'Yok / belirsiz',
  careerSwitchIntent: true,
  mainChallenge: 'Karar verememe',
  skills: [],
  sixMonthGoal: '',
  currentRole: '',
  targetRole: '',
  currentMood: 'Kararsız',
  isDemo: false,
};

export const DEMO_STATE: RotaState = {
  onboardingComplete: true,
  profile: {
    name: 'Mert',
    age: 24,
    city: 'İstanbul',
    housing: 'Kira',
    monthlyNetIncome: 34000,
    fixedExpenses: 24500,
    variableExpenses: 7500,
    totalDebt: 48000,
    cashSavings: 22000,
    unemploymentRisk: 'Orta',
    militaryStatus: 'Tecilli',
    workStatus: 'SGK tam zamanlı',
    familyPressure: 'Belirgin',
    relationshipGoal: 'İlişki var',
    careerSwitchIntent: true,
    mainChallenge: 'Kariyer',
    skills: ['İçerik kurgusu', 'Excel ve raporlama', 'İletişim ve ikna'],
    sixMonthGoal: 'Mevcut işi bırakmadan dijital pazarlama veya veri destekli bir role geçip aylık gelirimi en az 45.000 TL bandına çıkarmak.',
    currentRole: 'Müşteri Operasyon Uzmanı',
    targetRole: 'Performans Pazarlama / Dijital Pazarlama Uzmanı',
    currentMood: 'Kararsız',
    isDemo: true,
  },
  onboardingSummary: {
    situationSummary:
      'İstanbul’da kirada yaşarken elinde 1 aydan az zorunlu gider tamponu (22.000 TL) var. İşinden memnun değilsin ama bugün körlemesine istifa etmek seni ilk aydan borç sarmalına sokar. Önce gelirini koruyup akşamları ve hafta sonları kontrollü bir geçiş zemini kurman en sağlıklı yol.',
    topPressureAreas: [
      {
        title: 'Nakit tamponunun inceliği',
        detail: '24.500 TL zorunlu gidere karşı 22.000 TL birikim, gelir kesintisine karşı neredeyse hiç manevra alanı bırakmıyor.',
      },
      {
        title: 'Kariyer sıkışmışlığı ve zaman yetersizliği',
        detail: 'Tam zamanlı operasyondan çıkarken yeni role geçmek için portföy ve görünürlük üretmen gerekiyor.',
      },
      {
        title: 'Kredi borcu ve aile beklentisi',
        detail: '48.000 TL borç varken riskli hamleler hem maddi hem zihinsel baskıyı aynı anda büyütür.',
      },
    ],
    topFinancialRisk:
      'Acil durum fonun 3 aylık zorunlu giderin (73.500 TL) çok altında. Gelir garantisi olmadan istifa etmek veya yeni kredi/taksit açmak en kritik riskin.',
    topSkills: ['İçerik kurgusu', 'Excel ve raporlama', 'İletişim ve ikna'],
    thirtyDayPlan: [
      {
        week: '1. Hafta',
        focus: 'Zemini ölç ve sızıntıları gör',
        action: 'Son 60 günlük kart ekstreni incele, zorunlu olmayan 2 aboneliği veya tekrar eden harcamayı kapat. Hedef rolden 10 gerçek ilan kaydet.',
      },
      {
        week: '2. Hafta',
        focus: 'Hedef role göre CV ve ilan analizi',
        action: '10 ilanda en çok tekrar eden 5 beceriyi çıkar. CV’ni bu kelimelere göre sadeleştirip eksik metriklerini not al.',
      },
      {
        week: '3. Hafta',
        focus: 'Mini portföy ve görünürlük',
        action: 'Gerçek bir marka veya hayali senaryo için 1 sayfalık kampanya/raporlama örneği hazırla; Excel + kurgu becerini birlikte göster.',
      },
      {
        week: '4. Hafta',
        focus: 'Düşük riskli test ve ilk başvurular',
        action: 'İşi bırakmadan haftada 5 hedefli başvuru ve sektörden 3 kişiye kısa network mesajı gönder.',
      },
    ],
    riskyDecisionToAvoid: {
      title: 'Yeni bir iş teklifi almadan istifa etmek',
      why: '22.000 TL birikimle kira ve faturaları 1 ay bile tam döndüremezsin. Önce en az 2-3 aylık güvenli geçiş payı veya imzalı yeni teklif gerekir.',
    },
  },
  weeklySteps: [
    {
      id: 'ws_1',
      title: 'Hedeflediğin pozisyondan 10 güncel ilan aç ve ortak 5 beceriyi listele',
      duration: '30 dk',
      cost: 'Ücretsiz',
      done: false,
    },
    {
      id: 'ws_2',
      title: 'Son ayın kart ekstresinde gereksiz 2 küçük harcama kalemini iptal et',
      duration: '20 dk',
      cost: 'Ücretsiz',
      done: false,
    },
    {
      id: 'ws_3',
      title: 'Mevcut CV’ni ROTA CV modülüne yapıştırıp eksik metriklerini belirle',
      duration: '15 dk',
      cost: 'Ücretsiz',
      done: false,
    },
  ],
  decisions: [
    {
      id: 'dec_demo_1',
      question: 'İşimden çok bunaldım, bu ay istifa edip kendime 2 ay alan açsam mı?',
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      isCrisis: false,
      shortDecision:
        'Şu an hemen istifa etmen mantıklı görünmüyor. 22.000 TL birikimin 1 aylık zorunlu giderini (24.500 TL) bile karşılamıyor; önce alternatif iş görüşmelerine başlaman daha güvenli.',
      realityCheck: [
        { factor: 'Nakit tamponu', assessment: '22.000 TL birikimle kira ve faturalar ilk ayda eksiye düşer.' },
        { factor: 'Borç yükü', assessment: '48.000 TL borç, işsiz kalınan her ay faiz ve stres baskısını artırır.' },
        { factor: 'Aylık net fazla', assessment: 'Mevcut gelir-gider dengen ayda sadece 2.000 TL civarı nefes payı bırakıyor.' },
        { factor: 'İş piyasası', assessment: 'Yeni bir rol bulup ilk maaşı almak çoğu zaman 6-12 hafta sürer.' },
      ],
      riskLevel: 'Şu an önerilmez',
      riskReason: 'İşsiz kalma ihtimali + yetersiz acil durum fonu birleştiğinde ilk 30 günde yüksek borç riski doğar.',
      weeklySteps: [
        { title: 'İş saatleri dışında haftada 3 saatlik geçiş takvimi belirle', duration: '15 dk', cost: 'Ücretsiz' },
        { title: 'Hızlı nakit için küçük bir freelance/kurgu hizmetini 1 sayfalık PDF’te topla', duration: '45 dk', cost: 'Ücretsiz' },
        { title: 'Hedef rolden 3 çalışana LinkedIn’den kısa, samimi bilgi alma mesajı yaz', duration: '25 dk', cost: 'Ücretsiz' },
      ],
      timingVerdict: 'Şimdilik bu kararı alma',
      timingReason: 'Duygusal yorgunluk anında alınan istifa kararı, maddi krizle birleşince seni eskisinden daha kötü bir işe mecbur bırakabilir.',
      followUpQuestion: 'İstifa etme isteğinin arkasında yöneticin/ekip baskısı mı var, yoksa işin kendisi mi artık sana uygun değil?',
      specialistNote:
        'Kendi isteğinle istifa ettiğinde kıdem tazminatı ve işsizlik maaşı hakları genellikle doğmaz; güncel mevzuat ve özel durumun için SGK veya bir iş hukuku uzmanından teyit almanı öneririz.',
      detectedTheme: 'İstifa baskısı ve finansal tampon eksikliği',
    },
  ],
  careerRoadmaps: [],
  cvAnalysis: null,
  economyNews: [
    {
      id: 'eco_demo_1',
      category: 'Konut ve kira',
      headline: 'Büyükşehirlerde kira yenileme dönemlerinde nakit planlaması öne çıkıyor',
      date: 'Güncel özet',
      source: 'ROTA Başlangıç Özeti',
      shortSummary:
        'Kira artış oranları ve depozito tutarları özellikle İstanbul gibi şehirlerde tek başına yaşamayı finansal olarak daha kırılgan hale getiriyor. Taşınma ve kontrat yenileme kararlarında yan giderler toplam bütçeyi hızlıca büyütüyor.',
      whoItAffects: 'Kirada yaşayanlar, taşınmayı veya ev arkadaşı değiştirmeyi planlayan gençler',
      shortTermImpact: 'Kira yenileme ayında nakit çıkışı ve bütçe sıkışması artabilir.',
      midTermImpact: 'Zorunlu gider oranı gelirin %50’sini aştığında birikim ve kariyer risk alma kapasitesi düşer.',
      expectedOrSurprise: 'Beklenen eğilim — kira baskısı son dönemlerde gündemin sabit başlıklarından biri.',
      impactOnUserLife: 'Zorunlu giderlerin zaten 24.500 TL seviyesinde; taşınma veya kontrat değişimi öncesinde depozito + nakliye payını ayrıca ayırman gerekir.',
      fomoWarning: '“Şimdi tutmazsam daha pahalı olur” paniğiyle bütçeni aşan bir eve imza atma.',
      reflectionQuestion: 'Bu gelişme senin 1 ay, 6 ay veya 3 yıl içindeki hedefini gerçekten değiştiriyor mu?',
    },
  ],
  economySources: [],
  cultureCard: {
    date: new Date().toISOString(),
    type: 'Kitap',
    title: 'Anlatamıyorum / Ya da Sessiz Kalmanın Gücü — Huzursuzluğun Kitabı (Seçilmiş Parçalar)',
    creator: 'Fernando Pessoa',
    year: '1982',
    whyRecommended:
      'Her şeyi hemen çözme baskısı hissettiğinde, karmaşık duyguları aceleyle kararlara dönüştürmeden isimlendirmene yardımcı olur.',
    moodConnection:
      'Kararsız ve sıkışmış hissettiğin günlerde büyük başarı hikâyeleri yerine gerçekçi ve derin bir gözlem dili daha iyi gelir.',
    timeRequired: '15–20 dakika (2-3 kısa bölüm)',
    microAction:
      'Okuduktan sonra defterine tek cümle yaz: “Şu an çözmek zorunda olmadığım ama kafamda sürekli dönen tek şey ne?”',
  },
  themeAnalysis: null,
  reminders: [
    {
      id: 'rem_1',
      title: 'Kredi kartı hesap kesim tarihini ve asgari değil toplam borcu kontrol et',
      dueDate: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
      category: 'Para',
      done: false,
    },
    {
      id: 'rem_2',
      title: 'Hedef rolden 3 ilana güncellenmiş CV ile başvur',
      dueDate: new Date(Date.now() + 86400000 * 5).toISOString().slice(0, 10),
      category: 'Kariyer',
      done: false,
    },
  ],
  deferredImpulses: [],
  homeFocus: {
    updatedAt: new Date().toISOString(),
    dailyFocus:
      'Bugün büyük karar verme günü değil. İşini koruyarak hedef rol için sadece 1 somut adım at ve nakit tamponunu büyütmeye odaklan.',
    shouldDecideNow: 'Önce bilgi topla',
    shouldDecideReason:
      'Acil durum birikimin 1 aylık zorunlu giderin altında olduğu için radikal adımlar yerine veri ve teklif toplamak daha güvenli.',
    riskToAvoid: 'Yeni teklif olmadan istifa etmek veya yeni kredi/taksit yüküne girmek.',
    recentThemeHighlight:
      'Son konuşmanda “işten çıkıp nefes alma isteği” ile “finansal güvence ihtiyacı” aynı anda öne çıkıyor gibi görünüyor.',
  },
};

export const FRESH_STATE: RotaState = {
  onboardingComplete: false,
  profile: EMPTY_PROFILE,
  onboardingSummary: null,
  weeklySteps: [],
  decisions: [],
  careerRoadmaps: [],
  cvAnalysis: null,
  economyNews: [],
  economySources: [],
  cultureCard: null,
  themeAnalysis: null,
  reminders: [],
  deferredImpulses: [],
  homeFocus: null,
};

export function loadRotaState(): RotaState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return FRESH_STATE;
    const parsed = JSON.parse(raw) as Partial<RotaState>;
    return {
      ...FRESH_STATE,
      ...parsed,
      profile: {
        ...EMPTY_PROFILE,
        ...(parsed.profile || {}),
      },
      weeklySteps: Array.isArray(parsed.weeklySteps) ? parsed.weeklySteps : [],
      decisions: Array.isArray(parsed.decisions) ? parsed.decisions : [],
      careerRoadmaps: Array.isArray(parsed.careerRoadmaps) ? parsed.careerRoadmaps : [],
      economyNews: Array.isArray(parsed.economyNews) ? parsed.economyNews : [],
      economySources: Array.isArray(parsed.economySources) ? parsed.economySources : [],
      reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
      deferredImpulses: Array.isArray(parsed.deferredImpulses) ? parsed.deferredImpulses : [],
    };
  } catch {
    return FRESH_STATE;
  }
}

export function saveRotaState(state: RotaState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function clearRotaState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function formatTRY(amount: number): string {
  const num = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${num.toLocaleString('tr-TR')} TL`;
}
