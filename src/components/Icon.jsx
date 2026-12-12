import {
  Atom,
  Briefcase,
  Certificate,
  Check,
  Circle,
  Clock,
  Cloud,
  CloudRain,
  CloudSnow,
  Code,
  Compass,
  CornersOut,
  Cube,
  Download,
  Envelope,
  Flask,
  FileText,
  GithubLogo,
  Globe,
  GraduationCap,
  Graph,
  Link,
  MagnifyingGlass,
  Medal,
  Monitor,
  Moon,
  Pulse,
  SpeakerHigh,
  SpeakerSlash,
  Sparkle,
  SquaresFour,
  Stack,
  Sun,
  Terminal,
  Wind,
  X,
  ArrowUp,
  ArrowUpRight,
  BookOpen,
} from '@phosphor-icons/react';

const MAP = {
  ai: Atom,
  fullstack: Code,
  client: Briefcase,
  certification: Certificate,
  academic: BookOpen,
  activity: Pulse,
  default: Circle,
  education: GraduationCap,
  badge: Medal,
  language: Globe,
  frameworks: Monitor,
  cube: Cube,
  doc: FileText,
  flask: Flask,
  github: GithubLogo,
  compass: Compass,
  check: Check,
  arrowUp: ArrowUp,
  arrowUpRight: ArrowUpRight,
  close: X,
  link: Link,
  layers: Stack,
  grid: SquaresFour,
  sparkle: Sparkle,
  mail: Envelope,
  download: Download,
  sparkle2: Sparkle,
  search: MagnifyingGlass,
  sun: Sun,
  moon: Moon,
  cloud: Cloud,
  rain: CloudRain,
  snow: CloudSnow,
  wind: Wind,
  volume: SpeakerHigh,
  mute: SpeakerSlash,
  focus: CornersOut,
  terminal: Terminal,
  graph: Graph,
  clock: Clock,
};

/* Names rendered at size 14 or below somewhere keep the regular
   weight for legibility at small sizes. Everything else uses light,
   closest to the previous hairline set. */
const SMALL = new Set([
  'activity',
  'badge',
  'doc',
  'github',
  'compass',
  'check',
  'arrowUp',
  'arrowUpRight',
  'close',
  'link',
  'layers',
  'grid',
  'sparkle',
  'mail',
  'download',
  'sparkle2',
  'search',
  'sun',
  'cloud',
  'rain',
  'snow',
  'wind',
  'volume',
  'mute',
  'focus',
  'terminal',
  'clock',
]);

export default function Icon({ name, size = 18, className = '', style, onClick }) {
  const effective = MAP[name] ? name : 'default';
  const Cmp = MAP[effective];
  return (
    <Cmp
      size={size}
      weight={SMALL.has(effective) ? 'regular' : 'light'}
      className={className}
      style={style}
      onClick={onClick}
      aria-hidden="true"
      focusable="false"
    />
  );
}
