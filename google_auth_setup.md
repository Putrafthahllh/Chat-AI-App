# 🔐 Google Social Login Setup Guide

Fitur **Google Login** sudah diimplementasikan di aplikasi (Tombol & Logic), tetapi agar bisa berfungsi, Anda perlu melakukan konfigurasi di **Google Cloud Console** dan **Supabase Dashboard**.

## 1. Google Cloud Console Setup

1. Buka [Google Cloud Console](https://console.cloud.google.com/).
2. Buat **Project Baru** (misal: `AppChatAI`).
3. Masuk ke **APIs & Services** > **OAuth consent screen**.
   - Pilih **External**.
   - Isi App Name, Support Email.
   - Save & Continue.
4. Masuk ke **Credentials** > **Create Credentials** > **OAuth client ID**.
   - **Application type**: Web application (Supabase menggunakan flow web untuk auth).
   - **Name**: `Supabase Client`.
   - **Authorized redirect URIs**:
     - Anda perlu URL Callback dari Supabase Project Anda.
     - Buka **Supabase Dashboard** > **Authentication** > **Providers** > **Google**.
     - Copy **Callback URL (for OAuth)** (biasanya `https://<project-ref>.supabase.co/auth/v1/callback`).
     - Paste URL tersebut ke Google Cloud Console redirect URIs.
   - Klik **Create**.
5. Copy **Client ID** dan **Client Secret** yang muncul.

## 2. Supabase Dashboard Setup

1. Buka **Supabase Dashboard** > **Authentication** > **Providers**.
2. Pilih **Google** dan aktifkan ("Enable Google Provider").
3. Paste **Client ID** dan **Client Secret** dari langkah sebelumnya.
4. Klik **Save**.

## 3. Redirect URL Whitelist (Penting!)

Agar login bisa kembali ke aplikasi (Deep Link), tambahkan URL Scheme aplikasi ke Supabase:

1. Buka **Supabase Dashboard** > **Authentication** > **URL Configuration**.
2. Di bagian **Redirect URLs**, tambahkan URL baru:
   - `appchatai://login-callback`
   - `appchatai://auth/callback` (untuk jaga-jaga)
3. Klik **Save**.

## 4. Test Login

- Batal/Reload aplikasi.
- Klik tombol **Sign in with Google**.
- Browser akan terbuka -> Login Akun Google -> Redirect kembali ke Aplikasi.
