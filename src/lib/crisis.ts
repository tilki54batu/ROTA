const CRISIS_PATTERNS = [
  /intihar/i,
  /kendime zarar/i,
  /kendimi öldür/i,
  /yaşamak istemiyorum/i,
  /hayatıma son/i,
  /ölmek istiyorum/i,
  /artık dayanamıyorum.*bitir/i,
  /bileklerimi/i,
  /şiddet görüyorum/i,
  /beni döv/i,
  /tehlike altındayım/i,
  /can güvenliğim yok/i,
];

export function detectCrisisSignals(text: string): boolean {
  if (!text) return false;
  return CRISIS_PATTERNS.some((pattern) => pattern.test(text));
}

export const CRISIS_HELP_CONTENT = {
  title: 'Şu an güvende olman her şeyden önce geliyor.',
  message:
    'Yazdıkların zor ve ağır bir andan geçtiğini gösteriyor. Bu uygulamadan tek başına bir çözüm çıkmaz; bu anı yalnız taşımana da gerek yok. Lütfen şu an güvendiğin bir arkadaşın, ailen ya da bir uzmanla bağlantı kur.',
  immediateSteps: [
    'Acil bir risk veya kendine zarar verme düşüncesi varsa hemen 112 Acil Çağrı Merkezi’ni ara.',
    'Şu an fiziksel olarak güvendiğin birinin yanına geç veya telefonla ara; yalnız kalma.',
    'Mümkün olan en kısa sürede bir psikiyatrist veya klinik psikologdan yüz yüze destek al.',
    'Şu an hayatınla ilgili hiçbir kalıcı karar alma — sadece bu günü güvenli şekilde geçir.',
  ],
  disclaimer:
    'ROTA profesyonel bir psikolojik danışmanlık, tıbbi müdahale veya acil yardım hizmeti değildir.',
};
