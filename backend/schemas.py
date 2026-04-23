from pydantic import BaseModel
from typing import Optional,List
from datetime import datetime

class UserCreate(BaseModel):
    email: str
    password: str

class UserLogin(BaseModel):
    email: str
    password: str

class ForgotPasswordEmailRequest(BaseModel):
    email: str

class ResetPasswordFinal(BaseModel):
    token: str
    new_password: str
    
class TodoCreate(BaseModel):
    title: str
    priority: Optional[str] = "Medium"
    tags: Optional[List[str]] = []

class TodoUpdate(BaseModel):
    title: str
    completed: bool
    priority: Optional[str] = "Medium"
    tags: Optional[List[str]] = []

class SubtaskCreate(BaseModel):
    title: str

class SubtaskUpdate(BaseModel):
    title: str
    completed: bool

class SubtaskOut(BaseModel):
    id: int
    title: str
    completed: bool

    class Config:
        from_attributes = True

class TagBase(BaseModel):
    name: str
    color: Optional[str] = "#6366f1"

class TagOut(TagBase):
    id: int
    class Config:
        from_attributes = True

class TodoOut(BaseModel):
    id: int
    title: str
    completed: bool
    priority: str
    tags: List[TagOut] = []
    subtasks:list[SubtaskOut] = []

    class Config:
        from_attributes = True

