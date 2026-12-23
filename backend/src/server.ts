import dotenv from 'dotenv';
import createApp from './app.js';

dotenv.config();
process.env.TZ = process.env.TZ || 'Asia/Jakarta';

const PORT = Number(process.env.PORT || 3001);
const app = createApp();

app.listen(PORT, () => {
  console.log(`Server Toko Plastik berjalan di http://localhost:${PORT} (WIB)`);
});
