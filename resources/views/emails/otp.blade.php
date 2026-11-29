<!DOCTYPE html>
<html lang="fr">
<body style="margin:0;padding:24px;background:#0b1220;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
        <tr>
            <td align="center">
                <table role="presentation" width="480" cellspacing="0" cellpadding="0"
                       style="max-width:480px;background:#111a2e;border-radius:20px;padding:32px;color:#ffffff;">
                    <tr>
                        <td align="center" style="font-size:34px;font-weight:800;letter-spacing:6px;">
                            AIZA <span style="color:#ff5a4e;">?</span>
                        </td>
                    </tr>
                    <tr>
                        <td align="center" style="padding-top:20px;font-size:16px;line-height:1.6;color:#e2e8f0;">
                            Bonjour <strong>{{ $pseudo }}</strong>,<br>
                            @if($purpose === 'register')
                                voici votre code pour vérifier votre email :
                            @else
                                voici votre code pour votre première connexion :
                            @endif
                        </td>
                    </tr>
                    <tr>
                        <td align="center" style="padding:24px 0;">
                            <span style="display:inline-block;padding:14px 28px;border-radius:14px;background:#ff5a4e;
                                         font-size:34px;font-weight:700;letter-spacing:10px;color:#ffffff;">
                                {{ $code }}
                            </span>
                        </td>
                    </tr>
                    <tr>
                        <td align="center" style="font-size:13px;line-height:1.6;color:#94a3b8;">
                            Ce code expire dans 10 minutes.<br>
                            Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>