import os
import io
import threading
import sqlite3
import datetime
import json
import boto3
import boto3

sns = boto3.client("sns", region_name="ap-south-1")



from flask import Flask, render_template, request, jsonify, send_file, abort
from model import train_model_background, extract_embedding_for_image, MODEL_PATH

APP_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(APP_DIR, "attendance.db")
DATASET_DIR = os.path.join(APP_DIR, "dataset")
os.makedirs(DATASET_DIR, exist_ok=True)

TRAIN_STATUS_FILE = os.path.join(APP_DIR, "train_status.json")

app = Flask(__name__, static_folder="static", template_folder="templates")


def send_sms(phone_number, message):
    try:
        sns = boto3.client("sns", region_name="ap-south-1")  # update region as needed
        sns.publish(PhoneNumber=phone_number, Message=message)
    except Exception as e:
        # Do not let SMS delivery issues break attendance marking
        app.logger.warning("SMS send failed for %s: %s", phone_number, e)


# DB helpers
def init_db():
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute("""CREATE TABLE IF NOT EXISTS students (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    roll TEXT,
                    class TEXT,
                    section TEXT,
                    reg_no TEXT,
                    parent_phone TEXT,
                    created_at TEXT
                )""")
    c.execute("""CREATE TABLE IF NOT EXISTS attendance (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    student_id INTEGER,
                    name TEXT,
                    date TEXT,
                    UNIQUE(student_id, date)
                )""")
    conn.commit()
    conn.close()
init_db()


def write_train_status(status_dict):
    with open(TRAIN_STATUS_FILE, "w") as f:
        json.dump(status_dict, f)


def read_train_status():
    if not os.path.exists(TRAIN_STATUS_FILE):
        return {"running": False, "progress": 0, "message": "Not trained"}
    with open(TRAIN_STATUS_FILE, "r") as f:
        return json.load(f)


write_train_status({"running": False, "progress": 0, "message": "No training yet."})


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/add_student", methods=["GET", "POST"])
def add_student():
    if request.method == "GET":
        return render_template("add_student.html")
    data = request.form
    name = data.get("name", "").strip()
    roll = data.get("roll", "").strip()
    cls = data.get("class", "").strip()
    sec = data.get("sec", "").strip()
    reg_no = data.get("reg_no", "").strip()
    parent_phone = data.get("parent_phone", "").strip()
    if not name:
        return jsonify({"error": "name required"}), 400
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    now = datetime.datetime.utcnow().isoformat()
    c.execute(
        "INSERT INTO students (name, roll, class, section, reg_no, parent_phone, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        (name, roll, cls, sec, reg_no, parent_phone, now),
    )
    sid = c.lastrowid
    conn.commit()
    conn.close()
    os.makedirs(os.path.join(DATASET_DIR, str(sid)), exist_ok=True)
    return jsonify({"student_id": sid})


@app.route("/upload_face", methods=["POST"])
def upload_face():
    student_id = request.form.get("student_id")
    if not student_id:
        return jsonify({"error": "student_id required"}), 400
    files = request.files.getlist("images[]")
    saved = 0
    folder = os.path.join(DATASET_DIR, student_id)
    if not os.path.isdir(folder):
        os.makedirs(folder, exist_ok=True)
    for f in files:
        try:
            fname = f"{datetime.datetime.utcnow().timestamp():.6f}_{saved}.jpg"
            path = os.path.join(folder, fname)
            f.save(path)
            saved += 1
        except Exception as e:
            app.logger.error("save error: %s", e)
    return jsonify({"saved": saved})


@app.route("/train_model", methods=["GET"])
def train_model_route():
    status = read_train_status()
    if status.get("running"):
        return jsonify({"status": "already_running"}), 202
    write_train_status({"running": True, "progress": 0, "message": "Starting training"})
    t = threading.Thread(
        target=train_model_background,
        args=(
            DATASET_DIR,
            lambda p, m: write_train_status({"running": True, "progress": p, "message": m}),
        ),
    )
    t.daemon = True
    t.start()
    return jsonify({"status": "started"}), 202


@app.route("/train_status", methods=["GET"])
def train_status():
    return jsonify(read_train_status())


@app.route("/mark_attendance", methods=["GET"])
def mark_attendance_page():
    return render_template("mark_attendance.html")


@app.route("/recognize_face", methods=["POST"])
def recognize_face():
    if "image" not in request.files:
        return jsonify({"recognized": False, "error": "no image"}), 400
    img_file = request.files["image"]
    try:
        emb = extract_embedding_for_image(img_file.stream)
        if emb is None:
            return jsonify({"recognized": False, "error": "no face detected"}), 200
        from model import load_model_if_exists, predict_with_model

        clf = load_model_if_exists()
        if clf is None:
            return jsonify({"recognized": False, "error": "model not trained"}), 200
        pred_label, conf = predict_with_model(clf, emb)
        if conf < 0.5:
            return jsonify({"recognized": False, "confidence": float(conf)}), 200

        conn = sqlite3.connect(DB_PATH)
        c = conn.cursor()
        c.execute("SELECT name, parent_phone FROM students WHERE id=?", (int(pred_label),))
        row = c.fetchone()
        name = row[0] if row else "Unknown"
        parent_phone = row[1] if row else None

        today = datetime.date.today().isoformat()
        
        # Check if attendance already marked today
        c.execute("SELECT id FROM attendance WHERE student_id=? AND date=?", (int(pred_label), today))
        existing = c.fetchone()
        
        if existing:
            conn.close()
            return jsonify(
                {"recognized": True, "student_id": int(pred_label), "name": name, 
                 "confidence": float(conf), "already_marked": True, 
                 "message": "Attendance already marked today"}
            ), 200
        
        # Insert new attendance record
        try:
            c.execute(
                "INSERT INTO attendance (student_id, name, date) VALUES (?, ?, ?)",
                (int(pred_label), name, today),
            )
            conn.commit()
            
            if parent_phone:
                # Best-effort SMS; failures are logged and ignored
                try:
                    send_sms(parent_phone, f"Attendance marked for {name} on {today}")
                except Exception:
                    pass
            
            conn.close()
            return jsonify(
                {"recognized": True, "student_id": int(pred_label), "name": name, 
                 "confidence": float(conf), "already_marked": False}
            ), 200
        except sqlite3.IntegrityError:
            # Race condition: another request marked attendance
            conn.close()
            return jsonify(
                {"recognized": True, "student_id": int(pred_label), "name": name, 
                 "confidence": float(conf), "already_marked": True,
                 "message": "Attendance already marked today"}
            ), 200
    except Exception as e:
        app.logger.exception("recognize error")
        return jsonify({"recognized": False, "error": str(e)}), 500


@app.route("/attendance_record", methods=["GET"])
def attendance_record():
    period = request.args.get("period", "all")  # all, daily, weekly, monthly
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    q = "SELECT id, student_id, name, date FROM attendance"
    params = ()
    if period == "daily":
        today = datetime.date.today().isoformat()
        q += " WHERE date = ?"
        params = (today,)
    elif period == "weekly":
        start = (datetime.date.today() - datetime.timedelta(days=7)).isoformat()
        q += " WHERE date >= ?"
        params = (start,)
    elif period == "monthly":
        start = (datetime.date.today() - datetime.timedelta(days=30)).isoformat()
        q += " WHERE date >= ?"
        params = (start,)
    q += " ORDER BY date DESC LIMIT 5000"
    c.execute(q, params)
    rows = c.fetchall()
    conn.close()
    return render_template("attendance_record.html", records=rows, period=period)


@app.route("/download_csv", methods=["GET"])
def download_csv():
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute("SELECT id, student_id, name, date FROM attendance ORDER BY date DESC")
    rows = c.fetchall()
    conn.close()
    output = io.StringIO()
    output.write("id,student_id,name,date\n")
    for r in rows:
        output.write(f"{r[0]},{r[1]},{r[2]},{r[3]}\n")
    mem = io.BytesIO()
    mem.write(output.getvalue().encode("utf-8"))
    mem.seek(0)
    return send_file(mem, as_attachment=True, download_name="attendance.csv", mimetype="text/csv")


@app.route("/students", methods=["GET"])
def students_list():
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute("SELECT id, name, roll, class, section, reg_no, created_at FROM students ORDER BY id DESC")
    rows = c.fetchall()
    conn.close()
    data = [
        {
            "id": r[0],
            "name": r[1],
            "roll": r[2],
            "class": r[3],
            "section": r[4],
            "reg_no": r[5],
            "created_at": r[6],
        }
        for r in rows
    ]
    return jsonify({"students": data})


@app.route("/students/<int:sid>", methods=["DELETE"])
def delete_student(sid):
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute("DELETE FROM students WHERE id=?", (sid,))
    c.execute("DELETE FROM attendance WHERE student_id=?", (sid,))
    conn.commit()
    conn.close()
    folder = os.path.join(DATASET_DIR, str(sid))
    if os.path.isdir(folder):
        import shutil

        shutil.rmtree(folder, ignore_errors=True)
    return jsonify({"deleted": True})


@app.route("/students/<int:sid>", methods=["GET"])
def get_student(sid):
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute("SELECT id, name, roll, class, section, reg_no, parent_phone, created_at FROM students WHERE id=?", (sid,))
    row = c.fetchone()
    if not row:
        conn.close()
        return jsonify({"error": "Student not found"}), 404
    
    c.execute("SELECT date FROM attendance WHERE student_id=? ORDER BY date DESC LIMIT 100", (sid,))
    att_rows = c.fetchall()
    conn.close()
    
    student = {
        "id": row[0],
        "name": row[1],
        "roll": row[2],
        "class": row[3],
        "section": row[4],
        "reg_no": row[5],
        "parent_phone": row[6],
        "created_at": row[7],
        "attendance_history": [r[0] for r in att_rows]
    }
    return jsonify(student)


@app.route("/students/<int:sid>", methods=["PUT"])
def update_student(sid):
    data = request.json
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute(
        "UPDATE students SET name=?, roll=?, class=?, section=?, reg_no=?, parent_phone=? WHERE id=?",
        (data.get("name"), data.get("roll"), data.get("class"), data.get("section"), 
         data.get("reg_no"), data.get("parent_phone"), sid)
    )
    conn.commit()
    conn.close()
    return jsonify({"updated": True})


@app.route("/attendance_stats", methods=["GET"])
def attendance_stats():
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute("""
        SELECT date, COUNT(DISTINCT student_id) as count
        FROM attendance
        WHERE date >= date('now', '-30 days')
        GROUP BY date
        ORDER BY date
    """)
    rows = c.fetchall()
    conn.close()
    dates = [r[0] for r in rows]
    counts = [r[1] for r in rows]
    return jsonify({"dates": dates, "counts": counts})


@app.route("/dashboard_stats", methods=["GET"])
def dashboard_stats():
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    
    c.execute("SELECT COUNT(*) FROM students")
    total_students = c.fetchone()[0]
    
    c.execute("SELECT COUNT(*) FROM attendance WHERE date = date('now')")
    today_attendance = c.fetchone()[0]
    
    c.execute("SELECT COUNT(DISTINCT student_id) FROM attendance WHERE date = date('now')")
    unique_today = c.fetchone()[0]
    
    c.execute("SELECT COUNT(*) FROM attendance")
    total_records = c.fetchone()[0]
    
    conn.close()
    
    return jsonify({
        "total_students": total_students,
        "today_attendance": today_attendance,
        "unique_today": unique_today,
        "total_records": total_records,
        "attendance_rate": round((unique_today / total_students * 100) if total_students > 0 else 0, 1)
    })


@app.route("/manage_students", methods=["GET"])
def manage_students_page():
    return render_template("manage_students.html")


@app.route("/download_pdf", methods=["GET"])
def download_pdf():
    try:
        from reportlab.lib.pagesizes import letter, A4
        from reportlab.lib import colors
        from reportlab.lib.units import inch
        from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
        from reportlab.lib.styles import getSampleStyleSheet
        
        conn = sqlite3.connect(DB_PATH)
        c = conn.cursor()
        c.execute("SELECT id, student_id, name, date FROM attendance ORDER BY date DESC LIMIT 1000")
        rows = c.fetchall()
        conn.close()
        
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=A4)
        elements = []
        
        styles = getSampleStyleSheet()
        title = Paragraph("<b>Attendance Report</b>", styles['Title'])
        elements.append(title)
        elements.append(Spacer(1, 0.3*inch))
        
        data = [["ID", "Student ID", "Name", "Date"]]
        for r in rows:
            data.append([str(r[0]), str(r[1]), r[2], r[3]])
        
        table = Table(data)
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 10),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
            ('GRID', (0, 0), (-1, -1), 1, colors.black)
        ]))
        
        elements.append(table)
        doc.build(elements)
        
        buffer.seek(0)
        return send_file(buffer, as_attachment=True, download_name="attendance_report.pdf", mimetype="application/pdf")
    except ImportError:
        return jsonify({"error": "reportlab not installed. Run: pip install reportlab"}), 500


if __name__ == "__main__":
    app.run(debug=True)
