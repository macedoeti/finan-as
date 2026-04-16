from __future__ import annotations

import os
import sqlite3
from datetime import datetime
from pathlib import Path
from typing import Any

from flask import Flask, jsonify, request, send_from_directory

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = Path(os.environ.get("DATA_DIR", BASE_DIR / "data"))
DATABASE_PATH = Path(os.environ.get("DATABASE_PATH", DATA_DIR / "transformacao_carreira.db"))
FRONTEND_DIST = BASE_DIR.parent / "frontend" / "dist"


def create_app() -> Flask:
    app = Flask(__name__, static_folder=str(FRONTEND_DIST), static_url_path="/static")
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    init_db()

    @app.get("/api/health")
    def healthcheck():
        return jsonify({"status": "ok", "timestamp": datetime.utcnow().isoformat() + "Z"})

    @app.get("/api/students")
    def list_students():
        search_term = request.args.get("search", "").strip().lower()
        connection = get_connection()
        query = """
            SELECT
                id,
                full_name,
                email,
                phone,
                birth_date,
                target_area,
                education_level,
                status,
                notes,
                created_at
            FROM students
        """
        parameters: tuple[Any, ...] = ()

        if search_term:
            query += """
                WHERE
                    lower(full_name) LIKE ?
                    OR lower(email) LIKE ?
                    OR lower(target_area) LIKE ?
                    OR lower(status) LIKE ?
            """
            like_search = f"%{search_term}%"
            parameters = (like_search, like_search, like_search, like_search)

        query += " ORDER BY created_at DESC"
        rows = connection.execute(query, parameters).fetchall()
        students = [serialize_student(row) for row in rows]
        return jsonify({"students": students})

    @app.post("/api/students")
    def create_student():
        payload = request.get_json(silent=True) or {}
        errors = validate_student_payload(payload)

        if errors:
            return jsonify({"errors": errors}), 400

        connection = get_connection()
        cursor = connection.execute(
            """
            INSERT INTO students (
                full_name,
                email,
                phone,
                birth_date,
                target_area,
                education_level,
                status,
                notes,
                created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload["full_name"].strip(),
                payload["email"].strip().lower(),
                payload["phone"].strip(),
                payload["birth_date"],
                payload["target_area"].strip(),
                payload["education_level"].strip(),
                payload["status"].strip(),
                payload.get("notes", "").strip(),
                datetime.utcnow().isoformat() + "Z",
            ),
        )
        connection.commit()

        row = connection.execute(
            """
            SELECT
                id,
                full_name,
                email,
                phone,
                birth_date,
                target_area,
                education_level,
                status,
                notes,
                created_at
            FROM students
            WHERE id = ?
            """,
            (cursor.lastrowid,),
        ).fetchone()
        return jsonify({"student": serialize_student(row)}), 201

    @app.delete("/api/students/<int:student_id>")
    def delete_student(student_id: int):
        connection = get_connection()
        cursor = connection.execute("DELETE FROM students WHERE id = ?", (student_id,))
        connection.commit()

        if cursor.rowcount == 0:
            return jsonify({"error": "Aluno nao encontrado."}), 404

        return ("", 204)

    @app.get("/")
    def serve_frontend():
        index_file = FRONTEND_DIST / "index.html"
        if index_file.exists():
            return send_from_directory(FRONTEND_DIST, "index.html")
        return jsonify(
            {
                "message": "Frontend ainda nao foi gerado.",
                "next_step": "Execute o build do frontend para publicar a interface.",
            }
        ), 503

    @app.get("/<path:path>")
    def serve_static(path: str):
        requested_file = FRONTEND_DIST / path
        if requested_file.exists():
            return send_from_directory(FRONTEND_DIST, path)
        return send_from_directory(FRONTEND_DIST, "index.html")

    return app


def get_connection() -> sqlite3.Connection:
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def init_db() -> None:
    connection = get_connection()
    connection.execute(
        """
        CREATE TABLE IF NOT EXISTS students (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            full_name TEXT NOT NULL,
            email TEXT NOT NULL,
            phone TEXT NOT NULL,
            birth_date TEXT NOT NULL,
            target_area TEXT NOT NULL,
            education_level TEXT NOT NULL,
            status TEXT NOT NULL,
            notes TEXT DEFAULT '',
            created_at TEXT NOT NULL
        )
        """
    )
    connection.commit()


def serialize_student(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "full_name": row["full_name"],
        "email": row["email"],
        "phone": row["phone"],
        "birth_date": row["birth_date"],
        "target_area": row["target_area"],
        "education_level": row["education_level"],
        "status": row["status"],
        "notes": row["notes"],
        "created_at": row["created_at"],
    }


def validate_student_payload(payload: dict[str, Any]) -> dict[str, str]:
    required_fields = {
        "full_name": "Informe o nome do aluno.",
        "email": "Informe o e-mail.",
        "phone": "Informe o telefone.",
        "birth_date": "Informe a data de nascimento.",
        "target_area": "Informe a area de interesse.",
        "education_level": "Informe o nivel atual.",
        "status": "Informe o status do aluno.",
    }
    errors: dict[str, str] = {}

    for field, message in required_fields.items():
        value = payload.get(field, "")
        if not isinstance(value, str) or not value.strip():
            errors[field] = message

    email = payload.get("email", "")
    if isinstance(email, str) and email.strip() and "@" not in email:
        errors["email"] = "Informe um e-mail valido."

    birth_date = payload.get("birth_date", "")
    if isinstance(birth_date, str) and birth_date.strip():
        try:
            datetime.strptime(birth_date, "%Y-%m-%d")
        except ValueError:
            errors["birth_date"] = "Use uma data valida."

    return errors


app = create_app()


if __name__ == "__main__":
    app.run(debug=True, port=int(os.environ.get("PORT", "5001")))
