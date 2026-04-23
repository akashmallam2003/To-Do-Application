from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session,joinedload
import models, schemas, database, utils, auth, secrets
from datetime import datetime, timedelta
from fastapi_mail import FastMail, MessageSchema, ConnectionConfig

conf = ConnectionConfig(
    MAIL_USERNAME = "e3f65a4acf19c6",
    MAIL_PASSWORD = "51b49a54ab0974",
    MAIL_FROM = "admin@taskflow.com",
    MAIL_PORT = 587,
    MAIL_SERVER = "sandbox.smtp.mailtrap.io",
    MAIL_STARTTLS = True,
    MAIL_SSL_TLS = False,
    USE_CREDENTIALS = True
)

models.Base.metadata.create_all(bind=database.engine)
app = FastAPI(title="Todo API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_db():
    db = database.SessionLocal()
    try:
        yield db
    finally:
        db.close()


# Helper function for tags
def get_or_create_tags(db: Session, tag_names: list[str], user_id: int):
    tags = []
    for name in tag_names:
        name = name.strip()
        if not name: continue
        tag = db.query(models.Tag).filter_by(name=name, user_id=user_id).first()
        if not tag:
            tag = models.Tag(name=name, user_id=user_id)
            db.add(tag)
            db.flush()
        tags.append(tag)
    return tags


@app.post("/signup")
def signup(user: schemas.UserCreate, db: Session = Depends(get_db)):
    try:
        print("Incoming:",user)
        existing = db.query(models.User).filter(models.User.email == user.email).first()
        
        if existing:
            raise HTTPException(400, "User exists")

        new_user = models.User(email=user.email,password=utils.hash_password(user.password))
        db.add(new_user)
        db.commit()

        return {"message": "User created"}
    except Exception as e:
        print("ERROR:", e)
        raise HTTPException(500, str(e))


@app.post("/login")
def login(user: schemas.UserLogin, db: Session = Depends(get_db)):
    try:
        print("Login Attempt:",user.email)
        db_user=db.query(models.User).filter(models.User.email == user.email).first()

        if not db_user:
            raise HTTPException(401,"User not found")
        is_valid =utils.verify_password(user.password, db_user.password)

        if not is_valid:
            raise HTTPException(401, "Invalid credentials")

        token = auth.create_token({"user_id": db_user.id})
        return {"token": token}

    except Exception as e:
        print("ERROR:", e)
        raise HTTPException(500, str(e))


@app.post("/forgot-password/request")
async def request_password_reset(data: schemas.ForgotPasswordEmailRequest, db: Session = Depends(get_db)):
    user = db.query(models.User).filter_by(email=data.email).first()
    
    if not user:
        return {"message": "If this email is registered, a link has been sent."}

    token = secrets.token_urlsafe(32)
    user.reset_token = token
    user.token_expiry = datetime.utcnow() + timedelta(hours=1)
    db.commit()
    reset_link = f"http://localhost:5173/reset-password?token={token}"
    message = MessageSchema(
        subject="TaskFlow Password Reset",
        recipients=[user.email],
        body=f"""
        <html>
            <body>
                <p>Hi,</p>
                <p>You requested a password reset for your TaskFlow account.</p>
                <p>Click the link below to reset your password. This link expires in 1 hour:</p>
                <a href="{reset_link}">Reset Password</a>
                <p>If you did not request this, please ignore this email.</p>
            </body>
        </html>
        """,
        subtype="html"
    )

    fm = FastMail(conf)
    await fm.send_message(message)
    return {"message": "Verification link sent to email"}


@app.post("/forgot-password/confirm")
def confirm_password_reset(data: schemas.ResetPasswordFinal, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(
        models.User.reset_token == data.token,
        models.User.token_expiry > datetime.utcnow()).first()

    if not user:
        raise HTTPException(status_code=400, detail="Invalid or expired token")
    user.password = utils.hash_password(data.new_password)
    user.reset_token = None
    user.token_expiry = None
    db.commit()

    return {"message": "Password updated successfully"}

@app.post("/todos", response_model=schemas.TodoOut)
def create_todo(todo: schemas.TodoCreate, db: Session = Depends(get_db), user = Depends(auth.get_current_user)):
    tag_objects = get_or_create_tags(db, todo.tags, user.id)
    new_todo = models.Todo(
        title=todo.title,
        priority=todo.priority,
        tags=tag_objects,
        user_id=user.id
    )
    db.add(new_todo)
    db.commit()
    db.refresh(new_todo)
    return new_todo

@app.get("/todos")
def get_todos(db: Session = Depends(get_db),user = Depends(auth.get_current_user)):
    return db.query(models.Todo).options(joinedload(models.Todo.subtasks),joinedload(models.Todo.tags)).filter(models.Todo.user_id == user.id).all()

@app.put("/todos/{id}", response_model=schemas.TodoOut)
def update_todo(id: int, data: schemas.TodoUpdate, db: Session = Depends(get_db), user = Depends(auth.get_current_user)):
    todo = db.query(models.Todo).filter_by(id=id, user_id=user.id).first()
    if not todo:
        raise HTTPException(status_code=404, detail="Todo not found")
    todo.title = data.title
    todo.completed = data.completed
    todo.priority = data.priority
    todo.tags = get_or_create_tags(db, data.tags, user.id)
    db.commit()
    db.refresh(todo)
    return todo

@app.delete("/todos/{id}")
def delete_todo(id: int, db: Session = Depends(get_db), user = Depends(auth.get_current_user)):
    todo = db.query(models.Todo).filter_by(id=id, user_id=user.id).first()
    if not todo:
        raise HTTPException(status_code=404, detail="Todo not found")
    db.delete(todo)
    db.commit()
    return {"message": "Deleted"}

@app.post("/todos/{todo_id}/subtasks")
def add_subtask(todo_id: int, subtask: schemas.SubtaskCreate, db: Session = Depends(get_db), user = Depends(auth.get_current_user)):
    parent = db.query(models.Todo).filter_by(id=todo_id, user_id=user.id).first()
    if not parent: raise HTTPException(404, "Todo not found")
    
    new_sub = models.Subtask(title=subtask.title, todo_id=todo_id)
    db.add(new_sub)
    db.commit()
    db.refresh(new_sub)
    return new_sub

@app.put("/subtasks/{id}/toggle")
def toggle_subtask(id: int, db: Session = Depends(get_db), user = Depends(auth.get_current_user)):
    subtask = db.query(models.Subtask).join(models.Todo).filter(models.Subtask.id == id, models.Todo.user_id == user.id).first()
    if not subtask: raise HTTPException(status_code=404, detail="Subtask not found")
    subtask.completed = not subtask.completed
    db.commit()
    db.refresh(subtask)
    return subtask

@app.put("/subtasks/{subtask_id}")
def update_subtask(subtask_id: int, data: schemas.SubtaskUpdate,db: Session = Depends(get_db), user = Depends(auth.get_current_user)):
    subtask = db.query(models.Subtask).join(models.Todo).filter(models.Subtask.id == subtask_id, models.Todo.user_id == user.id).first()
    if not subtask: raise HTTPException(status_code=404, detail="Subtask not found")

    subtask.title = data.title
    subtask.completed = data.completed
    db.commit()
    db.refresh(subtask)
    return subtask

@app.delete("/subtasks/{id}")
def delete_subtask(id: int, db: Session = Depends(get_db), user = Depends(auth.get_current_user)):
    subtask = db.query(models.Subtask).join(models.Todo).filter(models.Subtask.id == id, models.Todo.user_id == user.id).first()
    if not subtask: raise HTTPException(status_code=404, detail="Subtask not found")
    db.delete(subtask)
    db.commit()
    return {"message": "Deleted subtask"}

@app.get("/me")
def get_me(user = Depends(auth.get_current_user)):
    return {"id": user.id, "email": user.email}

@app.get("/tags", response_model=list[schemas.TagOut])
def get_tags(db: Session = Depends(get_db), user = Depends(auth.get_current_user)):
    return db.query(models.Tag).filter(models.Tag.user_id == user.id).all()
