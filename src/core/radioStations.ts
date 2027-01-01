export interface RadioStation {
  id: string;
  name: string;
  genre: string;
  tag: string;
  streamUrl: string;
  fallbackUrl?: string;
}

/**
 * Complete 10-station Chicano Barber Radio preserved from original v5.9 (0% commercial ads).
 */
export const CHICANO_RADIO_STATIONS: RadioStation[] = [
  {
    id: 'westcoast_gfunk',
    name: 'West Coast G-Funk & LA Hip-Hop',
    genre: '2Pac · Dr. Dre · Snoop Dogg · Warren G',
    tag: 'WEST COAST',
    streamUrl: 'https://streams.fluxfm.de/hiphop/mp3-320/streams.fluxfm.de/',
    fallbackUrl: 'https://ice1.somafm.com/beatblender-128-mp3',
  },
  {
    id: 'chicano_oldies',
    name: 'Chicano Oldies & Lowrider Soul',
    genre: 'Brown-Eyed Soul · Tejano Oldies · Cruising Hits',
    tag: 'OLDIES',
    streamUrl: 'https://ice1.somafm.com/seveninch-128-mp3',
    fallbackUrl: 'https://ice1.somafm.com/groovesalad-128-mp3',
  },
  {
    id: 'dublab_la',
    name: 'Dublab Los Angeles Underground',
    genre: 'Underground Beat Scene · Experimental Hip-Hop · Vinyl Sets',
    tag: 'LA VINYL',
    streamUrl: 'https://dublab.out.airtime.pro/dublab_a',
    fallbackUrl: 'https://ice1.somafm.com/fluid-128-mp3',
  },
  {
    id: 'hongkong_huynhde',
    name: 'Hong Kong Classics & C-Pop Nghĩa Khí Huynh Đệ',
    genre: 'Cantopop · Nhạc Phim Giang Hồ TVB · Huynh Đệ Nghĩa Khí · C-Pop Vocal',
    tag: 'HK CLASSIC',
    streamUrl: 'https://stream.zeno.fm/0r0xa792kwzuv',
    fallbackUrl: 'https://ice1.somafm.com/lush-128-mp3',
  },
  {
    id: 'california_vocal',
    name: 'California Vocal Hits & Pop Rock',
    genre: 'Synthpop Vocal · New Wave · California Classic Pop Rock',
    tag: 'CALI VOCAL',
    streamUrl: 'https://ice1.somafm.com/u80s-128-mp3',
    fallbackUrl: 'https://ice1.somafm.com/indiepop-128-mp3',
  },
  {
    id: 'viet_rap',
    name: 'Việt Rap & Urban Underground Hip-Hop',
    genre: 'Việt Rap Street · BoomBap · Trap 808 · Asian Urban Beats',
    tag: 'VIET RAP',
    streamUrl: 'https://streams.fluxfm.de/boomfm/mp3-320/streams.fluxfm.de/',
    fallbackUrl: 'https://ice1.somafm.com/fluid-128-mp3',
  },
  {
    id: 'smooth_jazz',
    name: 'Smooth Jazz & Classic Blues',
    genre: 'Smooth Jazz · Midnight Blues · Soul Saxophone',
    tag: 'JAZZ',
    streamUrl: 'https://ice1.somafm.com/sonicuniverse-128-mp3',
    fallbackUrl: 'https://ice1.somafm.com/illstreet-128-mp3',
  },
  {
    id: 'lofi_chill',
    name: 'Downtown Lo-Fi Chill Beats',
    genre: 'Downtempo · Lo-Fi ChillHop · Instrumental',
    tag: 'LO-FI',
    streamUrl: 'https://ice1.somafm.com/groovesalad-128-mp3',
    fallbackUrl: 'https://ice1.somafm.com/vaporwaves-128-mp3',
  },
  {
    id: 'rio_latin',
    name: 'Rio Samba, Bossa & Latin Grooves',
    genre: 'Brazilian Samba · Bossa Nova · Afro-Cuban · Latin Percussion',
    tag: 'LATIN',
    streamUrl: 'https://ice1.somafm.com/bossa-128-mp3',
    fallbackUrl: 'https://ice1.somafm.com/groovesalad-128-mp3',
  },
  {
    id: 'paris_gypsy',
    name: 'Paris Vintage Jazz Manouche & Gypsy',
    genre: 'Gypsy Jazz · French Vintage Swing · Django Reinhardt Style',
    tag: 'VINTAGE',
    streamUrl: 'https://ice1.somafm.com/illstreet-128-mp3',
    fallbackUrl: 'https://ice1.somafm.com/seveninch-128-mp3',
  },
];
