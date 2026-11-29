<?php

namespace App\Services;

use App\Mail\OtpMail;
use App\Models\OtpCode;
use App\Models\User;
use Illuminate\Support\Facades\Mail;

class OtpService
{
    public const TTL_MINUTES    = 10;
    public const MAX_ATTEMPTS   = 5;
    public const RESEND_SECONDS = 60;

    /**
     * Génère et envoie un code. Retourne false si le délai de renvoi n'est pas écoulé.
     */
    public function send(User $user, string $purpose): bool
    {
        if ($this->cooldown($user, $purpose) > 0) {
            return false;
        }

        // Invalide les anciens codes encore actifs
        OtpCode::where('user_id', $user->id)
            ->where('purpose', $purpose)
            ->whereNull('consumed_at')
            ->update(['consumed_at' => now()]);

        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        OtpCode::create([
            'user_id'    => $user->id,
            'purpose'    => $purpose,
            'code_hash'  => $this->hash($code),
            'expires_at' => now()->addMinutes(self::TTL_MINUTES),
        ]);

        Mail::to($user->email)->send(new OtpMail($code, $purpose, (string) $user->pseudo));

        return true;
    }

    /**
     * Retourne : ok | invalid | expired | locked
     */
    public function verify(User $user, string $purpose, string $code): string
    {
        $otp = OtpCode::where('user_id', $user->id)
            ->where('purpose', $purpose)
            ->whereNull('consumed_at')
            ->latest('id')
            ->first();

        if (! $otp || $otp->expires_at->isPast()) {
            return 'expired';
        }

        if ($otp->attempts >= self::MAX_ATTEMPTS) {
            return 'locked';
        }

        if (! hash_equals($otp->code_hash, $this->hash($code))) {
            $otp->increment('attempts');

            return 'invalid';
        }

        $otp->update(['consumed_at' => now()]);

        return 'ok';
    }

    /**
     * Secondes restantes avant de pouvoir renvoyer un code.
     */
    public function cooldown(User $user, string $purpose): int
    {
        $last = OtpCode::where('user_id', $user->id)
            ->where('purpose', $purpose)
            ->latest('id')
            ->first();

        if (! $last) {
            return 0;
        }

        $elapsed = abs(now()->timestamp - $last->created_at->timestamp);

        return max(0, self::RESEND_SECONDS - $elapsed);
    }

    private function hash(string $code): string
    {
        return hash_hmac('sha256', $code, (string) config('app.key'));
    }
}