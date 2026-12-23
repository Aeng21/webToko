import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import PenggunaModel from '../models/penggunaModel.js';
import PengaturanModel from '../models/pengaturanModel.js';

const loginSchema = z.object({
  username: z.string().trim().min(1, 'Username wajib diisi'),
  password: z.string().min(1, 'Password wajib diisi'),
});

class AuthController {
  static async login(req: Request, res: Response): Promise<void> {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: parsed.error.issues.map((i) => i.message).join(', '),
      });
      return;
    }

    const { username, password } = parsed.data;
    const user = await PenggunaModel.findByUsername(username.toLowerCase());
    if (!user) {
      res.status(401).json({
        success: false,
        message: 'Username atau password salah.',
      });
      return;
    }

    const cocok = await bcrypt.compare(password, user.password_hash);
    if (!cocok) {
      res.status(401).json({
        success: false,
        message: 'Username atau password salah.',
      });
      return;
    }

    req.session.user = {
      id: user.id,
      username: user.username,
      nama_lengkap: user.nama_lengkap,
      peran: user.peran,
    };

    req.session.save((err) => {
      if (err) {
        console.error('Gagal menyimpan session:', err);
        res.status(500).json({ success: false, message: 'Gagal membuat sesi login.' });
        return;
      }
      res.json({
        success: true,
        message: `Selamat datang, ${user.nama_lengkap}!`,
        data: { user: req.session.user },
      });
    });
  }

  static async logout(req: Request, res: Response): Promise<void> {
    req.session.destroy((err) => {
      if (err) {
        res.status(500).json({ success: false, message: 'Gagal keluar.' });
        return;
      }
      res.clearCookie('toko_plastik.sid');
      res.json({ success: true, message: 'Berhasil keluar.' });
    });
  }

  static async me(req: Request, res: Response): Promise<void> {
    if (!req.session?.user) {
      res.status(401).json({ success: false, message: 'Belum login.' });
      return;
    }
    const pengaturan = await PengaturanModel.get();
    res.json({
      success: true,
      data: {
        user: req.session.user,
        pengaturan,
      },
    });
  }
}

export default AuthController;
