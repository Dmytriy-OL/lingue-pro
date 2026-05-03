import aiosmtplib
from email.message import EmailMessage
from ..config import settings


async def send_email(to: str, subject: str, body: str) -> None:
    message = EmailMessage()
    message["From"] = settings.EMAIL_FROM
    message["To"] = to
    message["Subject"] = subject
    message.set_content(body)

    await aiosmtplib.send(
        message,
        hostname=settings.EMAIL_SMTP_HOST,
        port=settings.EMAIL_SMTP_PORT,
        username=settings.EMAIL_SMTP_USER,
        password=settings.EMAIL_SMTP_PASSWORD.get_secret_value(),
        start_tls=settings.EMAIL_SMTP_TLS,
        use_tls=settings.EMAIL_SMTP_SSL
    )


async def send_verification_email(email: str, token: str) -> None:
    link = f"{settings.FRONTEND_URL}/verify-email?token={token}"
    subject = "Confirm your Lingue Pro email"
    body = (
        "Welcome to Lingue Pro!\n\n"
        "Please confirm your email by opening this link:\n"
        f"{link}\n\n"
        "What happens next:\n"
        "- If the token is valid, your account will be confirmed automatically.\n"
        "- You will be redirected to the app.\n"
        "- If the link expired, return to the app and request a new confirmation email.\n\n"
        "If you did not create this account, ignore this email."
    )
    await send_email(email, subject, body)


async def password_change_letter(email: str, token: str) -> None:
    link = f"{settings.FRONTEND_URL}/password-change?change={token}"
    subject = "Change password on Lingue-pro "
    body = f"Click to change password: {link}"
    await send_email(email, subject, body)
