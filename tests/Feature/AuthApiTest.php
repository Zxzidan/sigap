<?php

declare(strict_types=1);

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_register_fetch_profile_and_logout(): void
    {
        $register = $this->postJson('/api/auth/register', [
            'name' => 'Sari Wulandari',
            'email' => 'sari@tangguhbumi.id',
            'role' => 'warga',
            'password' => 'siagabumi2026',
            'password_confirmation' => 'siagabumi2026',
        ]);

        $register->assertCreated()
            ->assertJsonPath('user.name', 'Sari Wulandari')
            ->assertJsonPath('user.role', 'warga')
            ->assertJsonStructure(['user', 'token', 'message']);

        $token = (string) $register->json('token');

        $this->withToken($token)
            ->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.email', 'sari@tangguhbumi.id');

        $this->withToken($token)
            ->postJson('/api/auth/logout')
            ->assertOk();

        $this->withToken($token)
            ->getJson('/api/auth/me')
            ->assertUnauthorized();
    }

    public function test_user_can_login_and_invalid_password_is_rejected(): void
    {
        $this->postJson('/api/auth/register', [
            'name' => 'Joko Relawan',
            'email' => 'joko@tangguhbumi.id',
            'role' => 'relawan',
            'password' => 'relawan1234',
            'password_confirmation' => 'relawan1234',
        ])->assertCreated();

        $this->postJson('/api/auth/login', [
            'email' => 'joko@tangguhbumi.id',
            'password' => 'salahpassword',
        ])->assertUnprocessable();

        $this->postJson('/api/auth/login', [
            'email' => 'joko@tangguhbumi.id',
            'password' => 'relawan1234',
        ])
            ->assertOk()
            ->assertJsonPath('user.role', 'relawan')
            ->assertJsonStructure(['user', 'token']);
    }

    public function test_authenticated_user_can_update_profile_and_password(): void
    {
        $register = $this->postJson('/api/auth/register', [
            'name' => 'Budi Santoso',
            'email' => 'budi@sigap.id',
            'role' => 'warga',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])->assertCreated();

        $token = (string) $register->json('token');

        $this->withToken($token)
            ->putJson('/api/auth/profile', [
                'name' => 'Budi Santoso Relawan',
                'email' => 'budi.baru@sigap.id',
                'role' => 'relawan',
                'phone' => '081234567890',
                'region' => 'Candipuro, Lumajang',
            ])
            ->assertOk()
            ->assertJsonPath('user.name', 'Budi Santoso Relawan')
            ->assertJsonPath('user.role', 'relawan')
            ->assertJsonPath('user.phone', '081234567890')
            ->assertJsonPath('user.region', 'Candipuro, Lumajang');

        $this->withToken($token)
            ->putJson('/api/auth/password', [
                'current_password' => 'salahbanget',
                'password' => 'sandibaru2026',
                'password_confirmation' => 'sandibaru2026',
            ])
            ->assertUnprocessable();

        $this->withToken($token)
            ->putJson('/api/auth/password', [
                'current_password' => 'password123',
                'password' => 'sandibaru2026',
                'password_confirmation' => 'sandibaru2026',
            ])
            ->assertOk();

        $this->postJson('/api/auth/login', [
            'email' => 'budi.baru@sigap.id',
            'password' => 'sandibaru2026',
        ])->assertOk();
    }
}
