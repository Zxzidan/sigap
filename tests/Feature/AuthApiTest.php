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
}
