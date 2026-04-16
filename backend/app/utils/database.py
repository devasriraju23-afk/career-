"""
Database connection and initialization module.
Uses Motor (async MongoDB driver) for non-blocking database operations.
"""
from motor.motor_asyncio import AsyncIOMotorClient
from app.config import settings
import json
import os
import logging

logger = logging.getLogger(__name__)

# Global database client
client: AsyncIOMotorClient = None
db = None


async def connect_to_mongo():
    """Initialize MongoDB connection and seed initial data."""
    global client, db
    client = AsyncIOMotorClient(settings.MONGODB_URL)
    db = client[settings.DATABASE_NAME]
    logger.info(f"Connected to MongoDB: {settings.DATABASE_NAME}")

    # Create indexes
    await db.users.create_index("email", unique=True)
    await db.careers.create_index("role", unique=True)

    # Seed career data if collection is empty
    count = await db.careers.count_documents({})
    if count == 0:
        await seed_careers()


async def close_mongo_connection():
    """Close MongoDB connection gracefully."""
    global client
    if client:
        client.close()
        logger.info("Disconnected from MongoDB")


async def seed_careers():
    """Seed the database with initial career data from JSON file."""
    try:
        # Try to load from the data directory
        data_paths = [
            "/app/data/careers.json",
            "data/careers.json",
            "../data/careers.json"
        ]

        careers_data = None
        for path in data_paths:
            if os.path.exists(path):
                with open(path, "r") as f:
                    careers_data = json.load(f)
                break

        if careers_data:
            await db.careers.insert_many(careers_data)
            logger.info(f"Seeded {len(careers_data)} careers into database")
        else:
            logger.warning("No careers.json found, database will be empty")
    except Exception as e:
        logger.error(f"Failed to seed careers: {e}")


def get_database():
    """Return the database instance."""
    return db
