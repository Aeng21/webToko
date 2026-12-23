import { Request, Response, NextFunction } from 'express';

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.session?.user) {
    res.status(401).json({
      success: false,
      message: 'Silakan masuk terlebih dahulu.',
    });
    return;
  }
  next();
}

export function requireRole(peran: 'IBU' | 'ANAK') {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.session?.user) {
      res.status(401).json({
        success: false,
        message: 'Silakan masuk terlebih dahulu.',
      });
      return;
    }
    if (req.session.user.peran !== peran) {
      res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki izin untuk aksi ini.',
      });
      return;
    }
    next();
  };
}
