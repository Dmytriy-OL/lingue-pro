import asyncio
import logging
from sqlalchemy import select
from ..app.core.db.database import AsyncSession, local_session
from ..app.core.db.enams import LanguageLevel, StudyGoal
from ..app.models.language import Language
from ..app.models.course import Course
from ..app.models.course_category import CourseCategory
from ..app.models.course_category_link import CourseCategoryLink
from ..app.models.lesson import Lesson
from ..app.models.exercise import Exercise
from ..app.models.enums import CourseStatus, ExerciseType, ContentType

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

async def seed_data(session: AsyncSession) -> None:
    try:
        # 1. Seed Languages
        lang_res = await session.execute(select(Language))
        languages = lang_res.scalars().all()
        if not languages:
            logger.info("Seeding languages...")
            en = Language(iso_code="en", name_en="English", name_uk="Англійська")
            pl = Language(iso_code="pl", name_en="Polish", name_uk="Польська")
            de = Language(iso_code="de", name_en="German", name_uk="Німецька")
            session.add_all([en, pl, de])
            await session.commit()
            lang_res = await session.execute(select(Language))
            languages = lang_res.scalars().all()
        
        lang_map = {lang.iso_code: lang for lang in languages}
        
        # 2. Seed Categories
        cat_res = await session.execute(select(CourseCategory))
        categories = cat_res.scalars().all()
        if not categories:
            logger.info("Seeding categories...")
            c1 = CourseCategory(name="Загальна мова", slug="general", description="Курси загального спрямування")
            c2 = CourseCategory(name="Бізнес та робота", slug="business", description="Для професійного спілкування та кар'єри")
            c3 = CourseCategory(name="Подорожі", slug="travel", description="Мова для туризму та переїздів")
            c4 = CourseCategory(name="Граматика", slug="grammar", description="Поглиблене вивчення правил")
            session.add_all([c1, c2, c3, c4])
            await session.commit()
            cat_res = await session.execute(select(CourseCategory))
            categories = cat_res.scalars().all()
            
        cat_map = {cat.slug: cat for cat in categories}
        
        # 3. Seed Courses
        course_res = await session.execute(select(Course))
        courses = course_res.scalars().all()
        if not courses:
            logger.info("Seeding courses...")
            
            # Course 1: English for IT
            c1 = Course(
                language_id=lang_map["en"].id,
                title="Англійська для IT: Професійна комунікація",
                description="Опануйте професійну термінологію, навчайтеся проходити співбесіди та спілкуватися в команді.",
                level=LanguageLevel.B2,
                study_goal=StudyGoal.WORK,
                image_url="https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=600&auto=format&fit=crop&q=60",
                status=CourseStatus.PUBLISHED,
                estimated_hours=12,
                difficulty_score=3,
                price=0.0,
                is_premium=False
            )
            # Course 2: German for Travel
            c2 = Course(
                language_id=lang_map["de"].id,
                title="Німецька для подорожей: Швидкий старт",
                description="Базові фрази, розмовні діалоги та впевненість у типових ситуаціях під час поїздки.",
                level=LanguageLevel.A1,
                study_goal=StudyGoal.TRAVEL,
                image_url="https://images.unsplash.com/photo-1467269204594-9661b134dd2b?w=600&auto=format&fit=crop&q=60",
                status=CourseStatus.PUBLISHED,
                estimated_hours=8,
                difficulty_score=1,
                price=19.99,
                is_premium=True
            )
            # Course 3: Polish grammar from scratch
            c3 = Course(
                language_id=lang_map["pl"].id,
                title="Польська мова з нуля: Граматичний інтенсив",
                description="Вивчіть основи відмінювання, базову структуру речень та правопис.",
                level=LanguageLevel.A2,
                study_goal=StudyGoal.HOBBY,
                image_url="https://images.unsplash.com/photo-1543349689-9a4d426bee87?w=600&auto=format&fit=crop&q=60",
                status=CourseStatus.PUBLISHED,
                estimated_hours=10,
                difficulty_score=2,
                price=0.0,
                is_premium=False
            )
            # Course 4: English Grammar Masterclass
            c4 = Course(
                language_id=lang_map["en"].id,
                title="Майстерність англійської граматики (B2-C1)",
                description="Детальне вивчення складних часів, умовних речень та пасивного стану.",
                level=LanguageLevel.B2,
                study_goal=StudyGoal.EXAMS,
                image_url="https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=600&auto=format&fit=crop&q=60",
                status=CourseStatus.PUBLISHED,
                estimated_hours=15,
                difficulty_score=4,
                price=29.99,
                is_premium=True
            )
            
            session.add_all([c1, c2, c3, c4])
            await session.commit()
            
            # Add category links
            session.add_all([
                CourseCategoryLink(course_id=c1.id, category_id=cat_map["business"].id),
                CourseCategoryLink(course_id=c2.id, category_id=cat_map["travel"].id),
                CourseCategoryLink(course_id=c3.id, category_id=cat_map["grammar"].id),
                CourseCategoryLink(course_id=c4.id, category_id=cat_map["grammar"].id),
            ])
            await session.commit()
            
            # Add some lessons & exercises so they are clickable/usable
            # Course 1 Lesson 1
            l1 = Lesson(
                course_id=c1.id,
                title="Знайомство та Icebreakers в IT",
                objective="Навчитися коротко розповідати про свій досвід та роль в проекті",
                position=1,
                xp_reward=30,
                theory_text="Коли ви знайомитеся з командою, використовуйте такі конструкції:\n- I am a Software Engineer.\n- I am responsible for frontend development.",
                content_type=ContentType.TEXT
            )
            # Course 2 Lesson 1
            l2 = Lesson(
                course_id=c2.id,
                title="Привітання та перші фрази",
                objective="Вивчити німецькі привітання та базові фрази ввічливості",
                position=1,
                xp_reward=30,
                theory_text="Німецькі привітання:\n- Hallo! (Привіт)\n- Guten Morgen! (Доброго ранку)\n- Danke schön. (Дякую)",
                content_type=ContentType.TEXT
            )
            session.add_all([l1, l2])
            await session.commit()
            
            # Exercises
            e1 = Exercise(
                lesson_id=l1.id,
                title="Переклад ролі",
                prompt="Перекладіть: 'Я фронтенд розробник'",
                exercise_type=ExerciseType.TRANSLATION,
                content_type=ContentType.TEXT,
                correct_answer="I am a frontend developer",
                points=10,
                position=1
            )
            e2 = Exercise(
                lesson_id=l2.id,
                title="Привітання",
                prompt="Як німецькою буде 'Дякую'?",
                exercise_type=ExerciseType.MULTIPLE_CHOICE,
                content_type=ContentType.TEXT,
                options_json='["Hallo", "Bitte", "Danke", "Tschüss"]',
                correct_answer="Danke",
                points=10,
                position=1
            )
            session.add_all([e1, e2])
            await session.commit()
            
            logger.info("Successfully seeded mock courses, lessons, and exercises.")
        else:
            logger.info("Courses table is not empty, skipping seeding.")
            
    except Exception as e:
        logger.error(f"Error seeding data: {e}")
        await session.rollback()

async def main():
    async with local_session() as session:
        await seed_data(session)

if __name__ == "__main__":
    loop = asyncio.get_event_loop()
    loop.run_until_complete(main())
