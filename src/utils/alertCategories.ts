import { AlertCategoryDef } from '../types/index.js';

export const ALERT_CATEGORIES: AlertCategoryDef[] = [
  {
    id: 'BLOCKING_CAR',
    title: 'Aracınız aracıma engel oluyor',
    subtitle: 'Park yerinden çıkış yapmam gerekiyor',
    icon: 'Car',
    urgency: 'urgent'
  },
  {
    id: 'BLOCKING_ENTRANCE',
    title: 'Aracınız garajı / bina girişini kapatıyor',
    subtitle: 'Garaj kapısı, rampa veya otopark geçişi kapalı',
    icon: 'Home',
    urgency: 'urgent'
  },
  {
    id: 'HEADLIGHTS_ON',
    title: 'Farlarınız veya iç lambanız açık kaldı',
    subtitle: 'Akü tükenme riski bulunuyor',
    icon: 'Lightbulb',
    urgency: 'normal'
  },
  {
    id: 'WINDOW_DOOR_OPEN',
    title: 'Cam veya kapı açık / aralık görünüyor',
    subtitle: 'Yağmur, hava şartları veya güvenlik riski',
    icon: 'DoorOpen',
    urgency: 'normal'
  },
  {
    id: 'POSSIBLE_DAMAGE',
    title: 'Aracınızda fark edilen hasar / sızıntı var',
    subtitle: 'Sıvı sızıntısı, çizik veya yakın tehlike',
    icon: 'AlertTriangle',
    urgency: 'normal'
  },
  {
    id: 'TOWING_RISK',
    title: 'Aracınız çekilmek üzere',
    subtitle: 'Bölgede çekici veya trafik zabıtası işlem yapıyor',
    icon: 'Truck',
    urgency: 'critical'
  },
  {
    id: 'FLAT_TIRE',
    title: 'Lastiğiniz inik veya patlak görünüyor',
    subtitle: 'Lastik hava basıncı belirgin şekilde düşük',
    icon: 'Disc',
    urgency: 'normal'
  },
  {
    id: 'COLLISION_SEEN',
    title: 'Park halindeki aracınıza vurulduğunu gördüm',
    subtitle: 'Manevra yapan başka bir aracın temas ettiği görüldü',
    icon: 'Zap',
    urgency: 'urgent'
  },
  {
    id: 'EMERGENCY_SAFETY',
    title: 'Acil Güvenlik Durumu',
    subtitle: 'Yangın, duman veya araçta canlı kalması (112 uyarılı)',
    icon: 'Flame',
    urgency: 'critical',
    isEmergency: true
  },
  {
    id: 'OTHER',
    title: 'Diğer Park Notu',
    subtitle: 'Araç sahibine kısa özel not iletin',
    icon: 'MessageSquare',
    urgency: 'normal'
  }
];

export const OWNER_QUICK_RESPONSES = [
  "Geliyorum — 2 dakikaya oradayım",
  "1 dakikaya geliyorum!",
  "5 dakikaya geliyorum, lütfen bekleyin",
  "Beni gizli sesli arayabilirsiniz",
  "Şu an gelemiyorum",
  "Haber verdiğiniz için teşekkürler"
];
