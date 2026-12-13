export type PlaceId = 'plaza' | 'lab' | 'workshop' | 'market' | 'library' | 'post';

export interface Link {
  label: string;
  url: string;
}

export interface Entry {
  /** Stable id, also used as a map contentId and deep link: #/c/<id> */
  id: string;
  title: string;
  /** Company or kind of project, e.g. '빌트온', '사이드 프로젝트' */
  org?: string;
  period?: string;
  summary: string;
  /** What I did, e.g. '프론트엔드 개발 및 퍼블리싱 (1인)' */
  role?: string;
  details: string[];
  tech?: string[];
  links?: Link[];
  image?: { src: string; alt: string };
}

/** A company with the projects done there (careers are grouped this way). */
export interface Company {
  name: string;
  role: string;
  period: string;
  entries: Entry[];
}

export interface Strength {
  title: string;
  points: string[];
}

export interface Education {
  school: string;
  detail: string;
  period: string;
}

export interface SkillGroup {
  title: string;
  items: string[];
}

export interface Place {
  id: PlaceId;
  /** Name shown on the building label and the big map. */
  name: string;
  /** Short label for the top menu (소개, 경력, …). */
  menuLabel: string;
  /** What visitors find here. */
  description: string;
  /** contentId of the interaction the menu / map travels to. */
  main: string;
}

/** A spot on the map: walking close opens its card automatically. */
export interface Interaction {
  place: PlaceId;
  /** Short label of the floating marker. */
  label: string;
  card: CardId;
}

/** Cards: either a whole section or a single entry (by entry id). */
export type CardId = 'about' | 'career' | 'projects' | 'planning' | 'skills' | 'contact' | 'credits' | 'guide' | 'site' | `entry:${string}`;

export interface Villager {
  /** Sprite id in public/assets/characters (see tools/character/character.config.json). */
  id: string;
  name: string;
  /** "Did you know" lines shown in a speech bubble when the player walks up. */
  lines: string[];
}

export interface Profile {
  name: string;
  nameEn: string;
  role: string;
  /** One-line tagline shown big on the about card, e.g. '상태 관리는 있어야 할 자리에, …' */
  headline: string;
  intro: string;
  careerSummary: { label: string; value: string }[];
  about: string[];
  email: string;
  links: Link[];
}

export interface EmailJsConfig {
  publicKey: string;
  serviceId: string;
  templateId: string;
}
