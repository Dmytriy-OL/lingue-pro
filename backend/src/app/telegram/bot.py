from aiogram import Bot, Dispatcher, types
from aiogram.filters import CommandStart
from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton, WebAppInfo
import logging

from ..core.config import settings

logger = logging.getLogger(__name__)

# Initialize bot and dispatcher
dp = Dispatcher()

@dp.message(CommandStart())
async def command_start_handler(message: types.Message) -> None:
    """
    Handles the /start command from Telegram.
    Greets the user and sends a button to launch the Mini App.
    """
    web_app_url = f"{settings.FRONTEND_URL}/tg-auth"
    # Telegram requires HTTPS for Web Apps. If FRONTEND_URL is HTTP, search CORS_ORIGINS for an HTTPS URL
    if not web_app_url.startswith("https://"):
        for origin in settings.CORS_ORIGINS:
            if origin.startswith("https://"):
                web_app_url = f"{origin}/tg-auth"
                break

    logger.info(f"User {message.from_user.id} started the bot. Sending WebApp URL: {web_app_url}")
    
    kb = InlineKeyboardMarkup(
        inline_keyboard=[
            [
                InlineKeyboardButton(
                    text="Відкрити додаток 🚀",
                    web_app=WebAppInfo(url=web_app_url)
                )
            ]
        ]
    )
    
    welcome_text = (
        f"Привіт, {message.from_user.first_name}! 👋\n\n"
        "Вітаємо у Lingue-pro — платформі для вивчення іноземних мов.\n"
        "Натисни кнопку нижче, щоб відкрити наш додаток прямо тут, у Telegram, та почати вчитися!"
    )
    
    await message.answer(welcome_text, reply_markup=kb)


async def main() -> None:
    if not settings.TELEGRAM_BOT_TOKEN:
        logger.error("TELEGRAM_BOT_TOKEN is not set in settings!")
        return
        
    bot = Bot(token=settings.TELEGRAM_BOT_TOKEN)
    logger.info("Starting Telegram Bot polling...")
    await dp.start_polling(bot)
