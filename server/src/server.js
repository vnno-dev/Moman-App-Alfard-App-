import { env } from './config/env.js';
import { checkDatabaseConnection } from './config/db.js';
import { app } from './app.js';

async function bootstrap() {
  try {
    await checkDatabaseConnection();
    console.log('✅ Koneksi PostgreSQL berhasil.');
  } catch (err) {
    console.warn(
      '⚠️ Database PostgreSQL belum dapat dihubungi saat startup:',
      err.message
    );
  }

  app.listen(env.PORT, () => {
    console.log(`🚀 Moman App API berjalan di ${env.BETTER_AUTH_URL}`);
    console.log(`📚 Dokumentasi Swagger tersedia di ${env.BETTER_AUTH_URL}/api-docs`);
  });
}

bootstrap();
