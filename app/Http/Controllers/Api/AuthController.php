<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ApiToken;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'email' => ['required', 'string', 'email', 'max:190', 'unique:users,email'],
            'role' => ['nullable', 'string', 'in:warga,relawan'],
            'password' => ['required', 'confirmed', Password::min(8)],
        ], [
            'name.required' => 'Nama lengkap wajib diisi.',
            'email.required' => 'Alamat email wajib diisi.',
            'email.email' => 'Format alamat email tidak valid.',
            'email.unique' => 'Email ini sudah terdaftar. Silakan masuk menggunakan akun Anda.',
            'password.required' => 'Kata sandi wajib diisi.',
            'password.confirmed' => 'Konfirmasi kata sandi tidak cocok.',
            'password.min' => 'Kata sandi minimal 8 karakter.',
        ]);

        $user = User::create([
            'name' => trim((string) $validated['name']),
            'email' => strtolower(trim((string) $validated['email'])),
            'role' => (string) ($validated['role'] ?? 'warga'),
            'password' => (string) $validated['password'],
        ]);

        $plainToken = $this->issueToken($user);

        return response()->json([
            'message' => 'Pendaftaran berhasil. Selamat datang di Tangguh Bumi.',
            'user' => $this->formatUser($user),
            'token' => $plainToken,
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ], [
            'email.required' => 'Alamat email wajib diisi.',
            'email.email' => 'Format alamat email tidak valid.',
            'password.required' => 'Kata sandi wajib diisi.',
        ]);

        $user = User::where('email', strtolower(trim((string) $validated['email'])))->first();

        if ($user === null || ! Hash::check((string) $validated['password'], (string) $user->password)) {
            return response()->json([
                'message' => 'Email atau kata sandi tidak sesuai.',
            ], 422);
        }

        $plainToken = $this->issueToken($user);

        return response()->json([
            'message' => 'Berhasil masuk ke akun Tangguh Bumi.',
            'user' => $this->formatUser($user),
            'token' => $plainToken,
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $apiToken = $this->resolveBearerToken($request);

        if ($apiToken === null || $apiToken->user === null) {
            return response()->json([
                'message' => 'Sesi tidak valid atau telah berakhir.',
            ], 401);
        }

        $apiToken->update(['last_used_at' => now()]);

        return response()->json([
            'user' => $this->formatUser($apiToken->user),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $apiToken = $this->resolveBearerToken($request);

        if ($apiToken !== null) {
            $apiToken->delete();
        }

        return response()->json([
            'message' => 'Anda telah keluar dari akun.',
        ]);
    }

    private function issueToken(User $user): string
    {
        $plainToken = Str::random(64);

        ApiToken::create([
            'user_id' => $user->id,
            'name' => 'web',
            'token_hash' => hash('sha256', $plainToken),
            'last_used_at' => now(),
            'expires_at' => now()->addDays(30),
        ]);

        return $plainToken;
    }

    private function resolveBearerToken(Request $request): ?ApiToken
    {
        $bearer = $request->bearerToken();
        if ($bearer === null || trim($bearer) === '') {
            return null;
        }

        $token = ApiToken::with('user')
            ->where('token_hash', hash('sha256', $bearer))
            ->first();

        if ($token === null) {
            return null;
        }

        if ($token->expires_at !== null && $token->expires_at->isPast()) {
            $token->delete();

            return null;
        }

        return $token;
    }

    /**
     * @return array{id: int, name: string, email: string, role: string, created_at: ?string}
     */
    private function formatUser(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role ?: 'warga',
            'created_at' => $user->created_at?->toIso8601String(),
        ];
    }
}
