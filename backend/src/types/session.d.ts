import 'express-session';

export interface SessionUser {
  id: number;
  username: string;
  nama_lengkap: string;
  peran: 'IBU' | 'ANAK';
}

declare module 'express-session' {
  interface SessionData {
    user?: SessionUser;
  }
}
