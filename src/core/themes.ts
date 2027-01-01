import { ThemeId } from './types';

export interface LivingThemeDefinition {
  id: ThemeId;
  nameVi: string;
  nameEn: string;
  taglineVi: string;
  swatchHex: string;
  accentHex: string;
  backdropImage?: string;
  scrimClass: string;
  ambientGlowClass: string;
}

/**
 * All 8 Living Themes restored from original v5.9, engineered with WCAG AA dark scrims
 * so text remains razor-sharp across every theme without mousemove DOM thrashing.
 */
export const LIVING_THEMES: LivingThemeDefinition[] = [
  {
    id: 'chicano_gold',
    nameVi: 'Chicano Gold Heritage',
    nameEn: 'Chicano Gold Heritage',
    taglineVi: 'Nền tối đồng thau chuẩn cổ điển Since 2015',
    swatchHex: '#C89D54',
    accentHex: '#C89D54',
    backdropImage: '/media/shop-interior.webp',
    scrimClass: 'bg-gradient-to-b from-[#12100E]/88 via-[#12100E]/92 to-[#12100E]',
    ambientGlowClass: 'from-[#C89D54]/14 via-transparent to-transparent',
  },
  {
    id: 'chicano_founder',
    nameVi: 'Nghệ Nhân Liêm Barber',
    nameEn: 'Founder Tribute',
    taglineVi: 'Chân dung người sáng lập & tinh thần thủ công',
    swatchHex: '#D4A55B',
    accentHex: '#D4A55B',
    backdropImage: '/media/liem-founder.webp',
    scrimClass: 'bg-gradient-to-b from-[#12100E]/82 via-[#12100E]/90 to-[#12100E]',
    ambientGlowClass: 'from-[#D4A55B]/16 via-transparent to-transparent',
  },
  {
    id: 'liem_family',
    nameVi: 'Gia Đình & Huynh Đệ',
    nameEn: 'Liem Family & Brotherhood',
    taglineVi: 'Kỷ niệm gia đình và tình anh em Chicano',
    swatchHex: '#B88944',
    accentHex: '#C89D54',
    backdropImage: '/media/liem-family.webp',
    scrimClass: 'bg-gradient-to-b from-[#12100E]/82 via-[#12100E]/90 to-[#12100E]',
    ambientGlowClass: 'from-[#C89D54]/12 via-transparent to-transparent',
  },
  {
    id: 'chicano_network',
    nameVi: 'Hệ Thống 21 Chi Nhánh',
    nameEn: '21-Branch National Flagship',
    taglineVi: 'Bản đồ chuỗi Bắc – Nam toàn quốc',
    swatchHex: '#E0B66A',
    accentHex: '#C89D54',
    backdropImage: '/media/liem-branches-banner.webp',
    scrimClass: 'bg-gradient-to-b from-[#12100E]/84 via-[#12100E]/92 to-[#12100E]',
    ambientGlowClass: 'from-[#E0B66A]/14 via-transparent to-transparent',
  },
  {
    id: 'midnight_titanium',
    nameVi: 'Midnight Titanium',
    nameEn: 'Midnight Titanium',
    taglineVi: 'Tối sâu sắc lạnh chuyên tâm vận hành POS',
    swatchHex: '#94A3B8',
    accentHex: '#C89D54',
    scrimClass: 'bg-[#0C0E12]/95',
    ambientGlowClass: 'from-[#64748B]/14 via-transparent to-transparent',
  },
  {
    id: 'burgundy_velvet',
    nameVi: 'Burgundy Velvet',
    nameEn: 'Burgundy Velvet',
    taglineVi: 'Rượu vang đỏ trầm ấm kiểu quý ông cổ điển',
    swatchHex: '#9E2A2B',
    accentHex: '#C89D54',
    scrimClass: 'bg-gradient-to-b from-[#1C0D0E]/92 via-[#140B0C]/95 to-[#12100E]',
    ambientGlowClass: 'from-[#9E2A2B]/20 via-transparent to-transparent',
  },
  {
    id: 'smoky_sandalwood',
    nameVi: 'Gỗ Đàn Hương Khói',
    nameEn: 'Smoky Sandalwood',
    taglineVi: 'Sắc gỗ nâu ấm mộc mạc, dịu mắt giờ cao điểm',
    swatchHex: '#8C6239',
    accentHex: '#C89D54',
    scrimClass: 'bg-gradient-to-b from-[#1B140E]/92 via-[#15100C]/95 to-[#12100E]',
    ambientGlowClass: 'from-[#8C6239]/18 via-transparent to-transparent',
  },
  {
    id: 'chicano_bandana',
    nameVi: 'Chicano Bandana',
    nameEn: 'Chicano Bandana',
    taglineVi: 'Họa tiết đường phố California cổ điển tương phản cao',
    swatchHex: '#334155',
    accentHex: '#C89D54',
    backdropImage: '/media/lookbook-pompadour.webp',
    scrimClass: 'bg-gradient-to-b from-[#101216]/86 via-[#12100E]/93 to-[#12100E]',
    ambientGlowClass: 'from-[#C89D54]/12 via-transparent to-transparent',
  },
];

export const DEFAULT_THEME_ID: ThemeId = 'chicano_gold';
