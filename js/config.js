'use strict';

const AUTH_HASH = location.hash;

const SUPABASE_URL = 'https://vrrbpkczncdiekpwlsha.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_pbSEjQF_9a4idsOMY7BKmA_8L_jpE8T';
const sb = (window.supabase && !SUPABASE_URL.includes('PROJECT-ID') && !SUPABASE_ANON_KEY.startsWith('ISI_'))
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
