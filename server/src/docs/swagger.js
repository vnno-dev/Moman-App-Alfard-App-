import { env } from '../config/env.js';

export const swaggerDocument = {
  openapi: '3.0.3',
  info: {
    title: 'Moman App REST API',
    version: '1.0.0',
    description:
      'Dokumentasi API Moman App — Pencatat keuangan pribadi (Express.js + PostgreSQL + Better Auth).',
  },
  servers: [
    {
      url: env.BETTER_AUTH_URL,
      description: 'Server API aktif',
    },
  ],
  tags: [
    { name: 'Health', description: 'Status server & database' },
    { name: 'Categories', description: 'Kategori transaksi bawaan & kustom' },
    { name: 'Transactions', description: 'Catat & kelola transaksi keuangan' },
    { name: 'Sync', description: 'Sinkronisasi offline-first (idempotent)' },
    { name: 'Analytics', description: 'Rekap bulanan, tren harian & peringatan boncos' },
    { name: 'Budgets', description: 'Batas pengeluaran harian & bulanan' },
    { name: 'User', description: 'Profil pengguna' },
    { name: 'Export', description: 'Unduh laporan CSV' },
  ],
  paths: {
    '/api/health': {
      get: {
        tags: ['Health'],
        summary: 'Cek status server dan koneksi PostgreSQL',
        responses: {
          200: { description: 'Server dan database sehat' },
        },
      },
    },
    '/api/v1/categories': {
      get: {
        tags: ['Categories'],
        summary: 'Ambil semua kategori bawaan dan milik pengguna',
        parameters: [
          { name: 'includeArchived', in: 'query', schema: { type: 'boolean' } },
          { name: 'type', in: 'query', schema: { type: 'string', enum: ['expense', 'income'] } },
        ],
        responses: { 200: { description: 'Daftar kategori' }, 401: { description: 'Belum login' } },
      },
      post: {
        tags: ['Categories'],
        summary: 'Tambah kategori kustom baru',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'type', 'icon', 'color'],
                properties: {
                  name: { type: 'string', example: 'Ngopi' },
                  type: { type: 'string', enum: ['expense', 'income', 'both'] },
                  icon: { type: 'string', example: 'coffee' },
                  color: { type: 'string', example: '#92400E' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Kategori dibuat' } },
      },
    },
    '/api/v1/categories/{id}': {
      patch: {
        tags: ['Categories'],
        summary: 'Ubah atau arsipkan kategori kustom',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Kategori diperbarui' } },
      },
    },
    '/api/v1/transactions': {
      get: {
        tags: ['Transactions'],
        summary: 'Ambil daftar transaksi dengan pencarian dan filter',
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'categoryId', in: 'query', schema: { type: 'string' } },
          { name: 'type', in: 'query', schema: { type: 'string', enum: ['expense', 'income'] } },
          { name: 'startDate', in: 'query', schema: { type: 'string', example: '2026-12-01' } },
          { name: 'endDate', in: 'query', schema: { type: 'string', example: '2026-12-31' } },
        ],
        responses: { 200: { description: 'Daftar transaksi' } },
      },
      post: {
        tags: ['Transactions'],
        summary: 'Catat transaksi baru (idempotent via clientId)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['categoryId', 'type', 'amount', 'transactionDate', 'clientId'],
                properties: {
                  categoryId: { type: 'string', format: 'uuid' },
                  type: { type: 'string', enum: ['expense', 'income'] },
                  amount: { type: 'number', example: 25000 },
                  note: { type: 'string', example: 'Nasi padang' },
                  transactionDate: { type: 'string', example: '2026-12-17' },
                  clientId: { type: 'string', format: 'uuid' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Transaksi dicatat' } },
      },
    },
    '/api/v1/transactions/{id}': {
      get: {
        tags: ['Transactions'],
        summary: 'Detail satu transaksi',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Detail transaksi' } },
      },
      patch: {
        tags: ['Transactions'],
        summary: 'Edit transaksi',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Transaksi diperbarui' } },
      },
      delete: {
        tags: ['Transactions'],
        summary: 'Hapus transaksi',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Transaksi dihapus' } },
      },
    },
    '/api/v1/sync/push': {
      post: {
        tags: ['Sync'],
        summary: 'Sinkronisasi batch antrian lokal ke server (idempotent)',
        responses: { 200: { description: 'Hasil sinkronisasi' } },
      },
    },
    '/api/v1/sync/pull': {
      get: {
        tags: ['Sync'],
        summary: 'Ambil data terbaru pengguna dari server',
        parameters: [{ name: 'since', in: 'query', schema: { type: 'string' } }],
        responses: { 200: { description: 'Snapshot data terbaru' } },
      },
    },
    '/api/v1/analytics/monthly': {
      get: {
        tags: ['Analytics'],
        summary: 'Rekap bulanan, status boncos, breakdown kategori, dan tren harian',
        parameters: [{ name: 'month', in: 'query', schema: { type: 'string', example: '2026-12' } }],
        responses: { 200: { description: 'Data analitik bulanan' } },
      },
    },
    '/api/v1/budgets': {
      get: {
        tags: ['Budgets'],
        summary: 'Daftar batas pengeluaran pengguna',
        responses: { 200: { description: 'Daftar batas' } },
      },
      post: {
        tags: ['Budgets'],
        summary: 'Simpan/perbarui batas pengeluaran harian atau bulanan',
        responses: { 201: { description: 'Batas disimpan' } },
      },
    },
    '/api/v1/budgets/{id}': {
      patch: {
        tags: ['Budgets'],
        summary: 'Update nominal atau status aktif batas pengeluaran',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Batas diperbarui' } },
      },
    },
    '/api/v1/user/profile': {
      get: {
        tags: ['User'],
        summary: 'Ambil profil pengguna aktif',
        responses: { 200: { description: 'Profil pengguna' } },
      },
      patch: {
        tags: ['User'],
        summary: 'Ubah nama tampilan pengguna',
        responses: { 200: { description: 'Profil diperbarui' } },
      },
    },
    '/api/v1/export/csv': {
      get: {
        tags: ['Export'],
        summary: 'Unduh file CSV transaksi dengan UTF-8 BOM',
        parameters: [
          { name: 'startDate', in: 'query', schema: { type: 'string' } },
          { name: 'endDate', in: 'query', schema: { type: 'string' } },
        ],
        responses: { 200: { description: 'Stream file CSV' } },
      },
    },
  },
};
