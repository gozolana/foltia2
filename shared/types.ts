export interface Chapter {
    timebaseTop: number;
    timebaseBottom: number;
    start: number;
    end: number;
    title: string; // e.g. 'OP', 'ED', 'Credits', 'Preview', 'Avant', etc.
}

export interface Metadata {
    album: string; // e.g. '機動戦士ガンダム', etc.
    title: string; // e.g. '◯◯の巻', etc.
    episode_id?: string;  // Optional, used for episodes. e.g. '06', '07', etc.
    chapters: Chapter[];
}