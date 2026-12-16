
from sqlalchemy import text
from app.core.database import engine

with engine.connect() as c:
    print("Search path:", c.execute(text("SHOW search_path")).scalar())
    print("Current schemas:", c.execute(text("SELECT current_schemas(true)")).scalar())
    print("App users:", c.execute(text("SELECT to_regclass('app.users')::text")).scalar())
    print("Default users:", c.execute(text("SELECT to_regclass('users')::text")).scalar())
