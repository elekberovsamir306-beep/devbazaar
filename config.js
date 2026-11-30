// Devbazaar ayarları.
// Supabase → Project Settings → API (və ya "API Keys") bölməsindən iki dəyəri buraya yapışdır.
// Boş qalsa, tətbiq "Demo rejim"də işləyir: məlumat yalnız həmin cihazda saxlanılır.
window.DEVBAZAAR = {
  supabaseUrl: 'https://rvtnchnxdebteyuarpko.supabase.co',        // məsələn: 'https://abcdefgh.supabase.co'
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ2dG5jaG54ZGVidGV5dWFycGtvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYwNTU2NTMsImV4cCI6MjExMTYzMTY1M30.ipGSwBBM6qrWrRHGGS1E_8h6hXEzmLqbIWjV_hV8eG8',    // "anon public" və ya "publishable" açar (gizli deyil, saytda olmalıdır)
  googleLogin: false,     // Google girişi Supabase-də qoşulandan sonra true et
  appScheme: 'az.devbazaar.app' // Android tətbiqində Google girişindən qayıtmaq üçün (dəyişmə)
};
