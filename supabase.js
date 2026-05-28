const { createClient } = supabase;

const SUPABASE_URL = 'https://vnqkkhjftoayfwqilaxg.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZucWtraGpmdG9heWZ3cWlsYXgnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc0NTI4NDMsImV4cCI6MjA5MzAyODg0M30.Md7lo_-WMr_XWddtJJcqgMqRFBqqjNvO8jWHjmBnWvs';

const db = createClient(SUPABASE_URL, SUPABASE_KEY);

async function signUp(email, password, fullName, isSeller = false) {
  const { data, error } = await db.auth.signUp({ email, password });
  if (error) return { success: false, error: error.message };
  
  if (!data.user) return { success: false, error: 'Registration failed' };
  
  await db.from('users').insert({
    id: data.user.id,
    email: email,
    full_name: fullName,
    role: isSeller ? 'seller' : 'buyer'
  });
  
  if (isSeller) {
    await db.from('seller_profiles').insert({ user_id: data.user.id });
  }
  
  return { success: true, user: data.user };
}

async function signIn(email, password) {
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error) return { success: false, error: error.message };
  
  let { data: profile } = await db
    .from('users')
    .select('role')
    .eq('id', data.user.id)
    .single();
  
  if (!profile) {
    await db.from('users').insert({
      id: data.user.id,
      email: data.user.email,
      full_name: data.user.user_metadata?.full_name || '',
      role: 'buyer'
    });
    profile = { role: 'buyer' };
  }
  
  return { success: true, user: data.user, profile };
}

async function signOut() {
  await db.auth.signOut();
}

async function getUser() {
  const { data: { user } } = await db.auth.getUser();
  return user;
}

function getRedirectPath(profile) {
  if (!profile) return 'dashboard.html';
  if (profile.role === 'admin') return 'admin/index.html';
  if (profile.role === 'seller') return 'seller/dashboard.html';
  return 'dashboard.html';
}

db.auth.onAuthStateChange((event, session) => {
  if (session) {
    document.querySelectorAll('.auth-only').forEach(el => el.style.display = 'flex');
    document.querySelectorAll('.guest-only').forEach(el => el.style.display = 'none');
  } else {
    document.querySelectorAll('.auth-only').forEach(el => el.style.display = 'none');
    document.querySelectorAll('.guest-only').forEach(el => el.style.display = 'flex');
  }
});