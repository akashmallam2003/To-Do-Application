from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, DateTime, Table
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from database import Base

todo_tags = Table(
    "todo_tags",
    Base.metadata,
    Column("todo_id", Integer, ForeignKey("todos.id"), primary_key=True),
    Column("tag_id", Integer, ForeignKey("tags.id"), primary_key=True)
)

class User(Base):
    __tablename__= "users"
    id = Column(Integer, primary_key=True)
    email = Column(String(100),unique=True)
    password = Column(String(200))
    reset_token = Column(String(100), nullable=True)
    token_expiry = Column(DateTime, nullable=True)
    tags = relationship("Tag", back_populates="owner")

class Todo(Base):
    __tablename__= "todos"
    id = Column(Integer, primary_key=True)
    title = Column(String(200))
    completed = Column(Boolean, default=False)
    priority = Column(String(20), default="Medium")
    user_id = Column(Integer, ForeignKey("users.id"))
    tags = relationship("Tag", secondary=todo_tags, back_populates="todos")
    subtasks = relationship("Subtask", back_populates="parent_todo", cascade="all, delete-orphan")

class Subtask(Base):
    __tablename__ = "subtasks"
    id = Column(Integer, primary_key=True)
    title = Column(String(100))
    completed = Column(Boolean, default=False)
    todo_id = Column(Integer, ForeignKey("todos.id"))
    parent_todo = relationship("Todo", back_populates="subtasks")

class Tag(Base):
    __tablename__ = "tags"
    id = Column(Integer, primary_key=True)
    name = Column(String(50))
    color = Column(String(20), default="#6366f1")
    user_id = Column(Integer, ForeignKey("users.id"))
    
    owner = relationship("User", back_populates="tags")
    todos = relationship("Todo", secondary=todo_tags, back_populates="tags")