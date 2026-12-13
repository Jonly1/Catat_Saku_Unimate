'use strict';
/* Konfigurasi Supabase (URL, anon/publishable key, klien). */

// Simpan hash URL dulu: library Supabase membacanya lalu menghapusnya (berisi token atau pesan error dari tautan email).
const AUTH_HASH = location.hash;

/* ---------- KONFIGURASI SUPABASE ----------
   Isi dua nilai ini dari Supabase > Project Settings > API.
   Pakai "anon public key" (aman ada di browser karena dijaga Row Level Security).
   JANGAN PERNAH memasukkan service_role key ke file ini. */
const SUPABASE_URL = 'https://vrrbpkczncdiekpwlsha.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_pbSEjQF_9a4idsOMY7BKmA_8L_jpE8T';
const sb = (window.supabase && !SUPABASE_URL.includes('PROJECT-ID') && !SUPABASE_ANON_KEY.startsWith('ISI_'))
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
