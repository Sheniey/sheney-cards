export type Room = 'kitchen' | 'bedroom';
export type HouseTarget = Room | 'rabbit' | 'cat' | 'bin';
export type GiftOrigin = 'gesture' | 'timeout';
export type VoiceStatus =
    | 'idle'
    | 'loading'
    | 'playing'
    | 'blocked'
    | 'unavailable'
    | 'ended';
export type MusicStatus = 'loading' | 'playing' | 'paused' | 'blocked' | 'error';
