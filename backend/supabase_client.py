
import os

from dotenv import load_dotenv
from supabase import create_client, Client

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")

SUPABASE_SECRET_KEY = os.getenv(
    "SUPABASE_SECRET_KEY"
)

SUPABASE_PUBLISHABLE_KEY = os.getenv(
    "SUPABASE_PUBLISHABLE_KEY"
)


# Privileged backend client
def get_supabase() -> Client:

    if not SUPABASE_URL or not SUPABASE_SECRET_KEY:

        raise ValueError(
            "Supabase admin credentials are missing."
        )

    return create_client(
        SUPABASE_URL,
        SUPABASE_SECRET_KEY
    )


# Authenticated user client
def get_user_supabase(access_token: str) -> Client:

    if not SUPABASE_URL or not SUPABASE_PUBLISHABLE_KEY:

        raise ValueError(
            "Supabase public credentials are missing."
        )

    if not access_token:

        raise ValueError(
            "User access token is missing."
        )

    client = create_client(
        SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY
    )

    client.postgrest.auth(access_token)

    return client


# Test connection
if __name__ == "__main__":

    try:

        supabase = get_supabase()

        buckets = supabase.storage.list_buckets()

        documents = (
            supabase.table("documents")
            .select("id")
            .limit(1)
            .execute()
        )

        chunks = (
            supabase.table("document_chunks")
            .select("id")
            .limit(1)
            .execute()
        )

        print("Supabase connected successfully!")

        print(
            "Available storage buckets:",
            len(buckets)
        )

        print("Documents table accessible.")

        print("Document chunks table accessible.")

    except Exception as error:

        print("Connection test failed.")
        print(type(error).__name__)
