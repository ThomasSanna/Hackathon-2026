"""Platform administration of organizer accounts."""

import uuid
from collections.abc import Sequence
from typing import Annotated

from fastapi import APIRouter, Query, Response, status
from sqlalchemy import delete, select

from app.api.crud import get_live, reject_nulls
from app.api.deps import AdminUser, DbSession
from app.core.errors import conflict, field_error
from app.core.security import hash_password
from app.models import Membership, User
from app.schemas.organization import UserAdminUpdate, UserCreate, UserRead
from app.services.privacy import anonymize_user

router = APIRouter(prefix="/users", tags=["users"])


@router.get("", response_model=list[UserRead])
def list_users(
    _: AdminUser,
    db: DbSession,
    limit: Annotated[int, Query(ge=1, le=500)] = 100,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> Sequence[User]:
    return db.scalars(
        select(User)
        .where(User.deleted_at.is_(None))
        .order_by(User.full_name)
        .limit(limit)
        .offset(offset)
    ).all()


@router.post("", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def create_user(body: UserCreate, _: AdminUser, db: DbSession) -> User:
    user = User(**body.model_dump(exclude={"password"}), password_hash=hash_password(body.password))
    db.add(user)
    db.commit()
    return user


@router.get("/{user_id}", response_model=UserRead)
def read_user(user_id: uuid.UUID, _: AdminUser, db: DbSession) -> User:
    user: User = get_live(db, User, user_id)
    return user


@router.patch("/{user_id}", response_model=UserRead)
def update_user(user_id: uuid.UUID, body: UserAdminUpdate, admin: AdminUser, db: DbSession) -> User:
    user: User = get_live(db, User, user_id)
    changes = body.model_dump(exclude_unset=True)
    reject_nulls(User, changes)
    if user.id == admin.id and changes.get("is_platform_admin") is False:
        raise field_error("is_platform_admin", "cannot_demote_yourself")
    for name, value in changes.items():
        setattr(user, name, value)
    db.commit()
    return user


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(user_id: uuid.UUID, admin: AdminUser, db: DbSession) -> Response:
    user: User = get_live(db, User, user_id)
    if user.id == admin.id:
        raise conflict("cannot_delete_yourself")
    anonymize_user(user)
    db.execute(delete(Membership).where(Membership.user_id == user.id))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
