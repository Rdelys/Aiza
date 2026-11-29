<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\OtpService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function __construct(private OtpService $otp)
    {
    }

    /* ------------------------------------------------------------
     | Inscription : crée le compte puis envoie un code par email
     * ---------------------------------------------------------- */
    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'pseudo'   => ['required', 'string', 'min:3', 'max:30', 'regex:/^[A-Za-z0-9_.-]+$/', 'unique:users,pseudo'],
            'email'    => ['required', 'email:rfc', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'avatar'   => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ], $this->messages());

        $user = User::create([
            'pseudo'   => $data['pseudo'],
            'email'    => $data['email'],
            'password' => $data['password'],
            'avatar'   => $request->hasFile('avatar')
                ? $request->file('avatar')->store('avatars', 'public')
                : null,
        ]);

        $this->otp->send($user, 'register');
        $this->rememberPending($request, $user, 'register');

        return response()->json([
            'step'    => 'otp',
            'purpose' => 'register',
            'email'   => $this->maskEmail($user->email),
        ]);
    }

    /* ------------------------------------------------------------
     | Connexion : mot de passe, puis OTP si email non vérifié
     | ou si c'est la toute première connexion
     * ---------------------------------------------------------- */
    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'identifiant' => ['required', 'string'],
            'password'    => ['required', 'string'],
        ], [
            'identifiant.required' => 'Entrez votre pseudo ou votre email.',
            'password.required'    => 'Entrez votre mot de passe.',
        ]);

        $user = User::where('email', $data['identifiant'])
            ->orWhere('pseudo', $data['identifiant'])
            ->first();

        if (! $user || ! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages([
                'identifiant' => 'Identifiants incorrects.',
            ]);
        }

        $remember = $request->boolean('remember');

        if (! $user->email_verified_at) {
            $purpose = 'register';
        } elseif (! $user->first_login_at) {
            $purpose = 'first_login';
        } else {
            Auth::login($user, $remember);
            $request->session()->regenerate();

            return response()->json(['redirect' => route('home')]);
        }

        $this->otp->send($user, $purpose);
        $this->rememberPending($request, $user, $purpose, $remember);

        return response()->json([
            'step'    => 'otp',
            'purpose' => $purpose,
            'email'   => $this->maskEmail($user->email),
        ]);
    }

    /* ------------------------------------------------------------
     | Vérification du code OTP
     * ---------------------------------------------------------- */
    public function verifyOtp(Request $request): JsonResponse
    {
        $request->validate([
            'code' => ['required', 'digits:6'],
        ], [
            'code.required' => 'Entrez le code à 6 chiffres.',
            'code.digits'   => 'Le code contient 6 chiffres.',
        ]);

        [$user, $purpose] = $this->pending($request);

        if (! $user) {
            return response()->json([
                'step'    => 'login',
                'message' => 'Session expirée. Reconnectez-vous.',
            ], 422);
        }

        $result = $this->otp->verify($user, $purpose, $request->string('code')->toString());

        if ($result !== 'ok') {
            $message = match ($result) {
                'expired' => 'Code expiré. Demandez un nouveau code.',
                'locked'  => 'Trop d\'essais. Demandez un nouveau code.',
                default   => 'Code incorrect.',
            };

            return response()->json(['message' => $message], 422);
        }

        if ($purpose === 'register') {
            $user->forceFill(['email_verified_at' => now()])->save();
            $this->forgetPending($request);

            return response()->json([
                'step'    => 'login',
                'message' => 'Email vérifié ! Connectez-vous pour continuer.',
            ]);
        }

        // first_login
        $user->forceFill(['first_login_at' => now()])->save();
        $remember = (bool) $request->session()->get('otp_remember', false);
        $this->forgetPending($request);

        Auth::login($user, $remember);
        $request->session()->regenerate();

        return response()->json(['redirect' => route('home')]);
    }

    /* ------------------------------------------------------------
     | Renvoyer le code
     * ---------------------------------------------------------- */
    public function resendOtp(Request $request): JsonResponse
    {
        [$user, $purpose] = $this->pending($request);

        if (! $user) {
            return response()->json(['message' => 'Session expirée. Reconnectez-vous.'], 422);
        }

        if (! $this->otp->send($user, $purpose)) {
            return response()->json([
                'message' => 'Patientez avant de demander un nouveau code.',
                'wait'    => $this->otp->cooldown($user, $purpose),
            ], 429);
        }

        return response()->json(['sent' => true, 'wait' => OtpService::RESEND_SECONDS]);
    }

    /* ------------------------------------------------------------
     | Déconnexion
     * ---------------------------------------------------------- */
    public function logout(Request $request): RedirectResponse|JsonResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return $request->expectsJson()
            ? response()->json(['redirect' => route('home')])
            : redirect()->route('home');
    }

    /* ------------------------------------------------------------
     | Outils
     * ---------------------------------------------------------- */
    private function rememberPending(Request $request, User $user, string $purpose, bool $remember = false): void
    {
        $request->session()->put([
            'otp_user_id'  => $user->id,
            'otp_purpose'  => $purpose,
            'otp_remember' => $remember,
        ]);
    }

    private function forgetPending(Request $request): void
    {
        $request->session()->forget(['otp_user_id', 'otp_purpose', 'otp_remember']);
    }

    /** @return array{0: ?User, 1: ?string} */
    private function pending(Request $request): array
    {
        $id      = $request->session()->get('otp_user_id');
        $purpose = $request->session()->get('otp_purpose');

        return [$id ? User::find($id) : null, $purpose];
    }

    private function maskEmail(string $email): string
    {
        [$name, $domain] = explode('@', $email, 2);

        return mb_substr($name, 0, 1) . str_repeat('•', max(2, mb_strlen($name) - 1)) . '@' . $domain;
    }

    private function messages(): array
    {
        return [
            'pseudo.required'  => 'Choisissez un pseudo.',
            'pseudo.min'       => 'Le pseudo doit contenir au moins 3 caractères.',
            'pseudo.max'       => 'Le pseudo ne peut pas dépasser 30 caractères.',
            'pseudo.regex'     => 'Lettres, chiffres, point, tiret et underscore uniquement.',
            'pseudo.unique'    => 'Ce pseudo est déjà pris.',
            'email.required'   => 'Entrez votre email.',
            'email.email'      => 'Adresse email invalide.',
            'email.unique'     => 'Cet email est déjà utilisé. Essayez de vous connecter.',
            'password.required'  => 'Choisissez un mot de passe.',
            'password.min'       => 'Au moins 8 caractères.',
            'password.confirmed' => 'Les mots de passe ne correspondent pas.',
            'avatar.image'     => 'Le fichier doit être une image.',
            'avatar.mimes'     => 'Formats acceptés : JPG, PNG, WEBP.',
            'avatar.max'       => 'Image trop lourde (2 Mo maximum).',
        ];
    }
}