
from fastapi import Depends, HTTPException
from fastapi.security import (
    HTTPBearer,
    HTTPAuthorizationCredentials
)

from backend.supabase_client import get_user_supabase


security = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):

    if credentials is None:

        raise HTTPException(
            status_code=401,
            detail="Authentication required.",
            headers={"WWW-Authenticate": "Bearer"}
        )

    token = credentials.credentials

    try:

        supabase = get_user_supabase(token)

        response = supabase.auth.get_user(token)

        user = response.user

    except Exception:

        raise HTTPException(
            status_code=401,
            detail="Unable to verify access token.",
            headers={"WWW-Authenticate": "Bearer"}
        )

    if user is None:

        raise HTTPException(
            status_code=401,
            detail="User not found."
        )

    return {
        "user_id": str(user.id),
        "email": user.email,
        "access_token": token
    }
