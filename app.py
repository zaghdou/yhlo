from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.orm import joinedload
from datetime import datetime, timedelta, timezone
import threading
import time
from werkzeug.utils import secure_filename
import os
from dotenv import load_dotenv

# --- Génération PDF ---
from reportlab.lib.pagesizes import A4
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.lib.units import cm

# --- WhatsApp via Twilio ---
from twilio.rest import Client

load_dotenv()

app = Flask(__name__)

# ====================== CONFIGURATION ======================
CORS(
    app,
    origins=["http://localhost:3000", "http://localhost:3001", "http://127.0.0.1:3000", "http://127.0.0.1:3001"],
    supports_credentials=True,
    allow_headers=["Content-Type", "User-ID", "Authorization"],
    methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"]
)

database_url = os.getenv('DATABASE_URL')
if database_url:
    app.config['SQLALCHEMY_DATABASE_URI'] = database_url
else:
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///maintenance.db'

app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['UPLOAD_FOLDER'] = 'uploads'

# Twilio config
account_sid = os.getenv('TWILIO_ACCOUNT_SID')
auth_token = os.getenv('TWILIO_AUTH_TOKEN')
twilio_whatsapp_number = os.getenv('TWILIO_WHATSAPP_NUMBER')

if not os.path.exists(app.config['UPLOAD_FOLDER']):
    os.makedirs(app.config['UPLOAD_FOLDER'])

db = SQLAlchemy(app)

# ====================== MODÈLES ======================
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    is_admin = db.Column(db.Boolean, default=False)

class Lab(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    date = db.Column(db.Date, nullable=False)
    day = db.Column(db.String(20), nullable=False)
    code = db.Column(db.String(10), unique=True, nullable=False)
    phone = db.Column(db.String(20), nullable=True)

class PreventiveMaintenance(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    code = db.Column(db.String(20), nullable=True)
    description = db.Column(db.Text, nullable=False)
    serial_number = db.Column(db.String(100), nullable=False)
    lab_id = db.Column(db.Integer, db.ForeignKey('lab.id'), nullable=False)
    machine_type = db.Column(db.String(20), nullable=False)
    status = db.Column(db.String(20), default='planifier')
    last_update = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    next_maintenance = db.Column(db.Date, nullable=False)
    pdf_filename = db.Column(db.String(255), nullable=True)
    technician_name = db.Column(db.String(100), nullable=True)
    technician_date = db.Column(db.Date, nullable=True)
    supervisor_name = db.Column(db.String(100), nullable=True)
    supervisor_date = db.Column(db.Date, nullable=True)

    lab = db.relationship('Lab', backref='maintenances')
    checklists = db.relationship('ChecklistItem', backref='maintenance', lazy=True, cascade="all, delete-orphan")
    histories = db.relationship('History', backref='maintenance', lazy=True, cascade="all, delete-orphan")

class ChecklistItem(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    maintenance_id = db.Column(db.Integer, db.ForeignKey('preventive_maintenance.id'), nullable=False)
    item_type = db.Column(db.String(50), nullable=False)
    no = db.Column(db.Integer, nullable=False)
    description = db.Column(db.Text, nullable=False)
    checked = db.Column(db.Boolean, default=False)
    notes = db.Column(db.Text, nullable=True)

class History(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    action = db.Column(db.String(50), nullable=False)
    maintenance_id = db.Column(db.Integer, db.ForeignKey('preventive_maintenance.id'), nullable=False)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    details = db.Column(db.Text)

ALLOWED_CATEGORIES = ['electronique', 'electrique', 'informatique', 'mecanique', 'hydraulique', 'autre']

class CurativeMaintenance(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    code = db.Column(db.String(20), nullable=True)
    description = db.Column(db.Text, nullable=False)
    serial_number = db.Column(db.String(100), nullable=False)
    lab_id = db.Column(db.Integer, db.ForeignKey('lab.id'), nullable=False)
    machine_type = db.Column(db.String(20), nullable=False)

    category = db.Column(db.String(30), nullable=False, default='autre')
    details_electronique = db.Column(db.Text, nullable=True)
    details_electrique = db.Column(db.Text, nullable=True)
    details_informatique = db.Column(db.Text, nullable=True)
    details_mecanique = db.Column(db.Text, nullable=True)
    details_hydraulique = db.Column(db.Text, nullable=True)
    details_autre = db.Column(db.Text, nullable=True)

    intervention_date = db.Column(db.Date, nullable=True)
    start_time = db.Column(db.DateTime, nullable=True)
    end_time = db.Column(db.DateTime, nullable=True)
    status = db.Column(db.String(20), default='en_cours')

    technician_name = db.Column(db.String(100), nullable=True)
    technician_date = db.Column(db.Date, nullable=True)

    pdf_filename = db.Column(db.String(255), nullable=True)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    last_update = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    lab = db.relationship('Lab', backref='curative_maintenances')
    histories = db.relationship('HistoryCurative', backref='curative_maintenance', lazy=True, cascade="all, delete-orphan")

class HistoryCurative(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    action = db.Column(db.String(50), nullable=False)
    maintenance_id = db.Column(db.Integer, db.ForeignKey('curative_maintenance.id'), nullable=False)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    details = db.Column(db.Text)
# ====================== MODÈLE PACKING LIST ======================

class PackingList(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    invoice_no = db.Column(db.String(50), nullable=False)
    bill_to = db.Column(db.Text, nullable=False)
    ship_to = db.Column(db.Text, nullable=False)
    contact_name = db.Column(db.String(100), nullable=False)
    contact_phone = db.Column(db.String(30), nullable=False)
    date = db.Column(db.Date, default=datetime.utcnow().date())
    total_items = db.Column(db.Integer, default=0)
    number_of_cartons = db.Column(db.Integer, nullable=False, default=1)
    pdf_filename = db.Column(db.String(255), nullable=True)

    items = db.relationship('PackingItem', backref='packing_list', lazy=True, cascade="all, delete-orphan")


class PackingItem(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    packing_id = db.Column(db.Integer, db.ForeignKey('packing_list.id'), nullable=False)
    carton_no = db.Column(db.String(10), nullable=False)  # No.1, No.2, etc.
    product_no = db.Column(db.String(50), nullable=False)
    description = db.Column(db.Text, nullable=False)
    specs = db.Column(db.String(50), nullable=True)
    qty = db.Column(db.Integer, nullable=False)
    checked = db.Column(db.Boolean, default=True)  # La coche manuelle (✓ ou X)


# ====================== GÉNÉRATION PDF PACKING LIST ======================

def generate_packing_pdf(packing):
    filename = f"packing_{packing.id}_{int(time.time())}.pdf"
    filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)

    doc = SimpleDocTemplate(filepath, pagesize=A4, topMargin=1*cm, bottomMargin=1*cm, leftMargin=1.5*cm, rightMargin=1.5*cm)
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(name='TitleBold', fontSize=18, alignment=1, spaceAfter=30, fontName='Helvetica-Bold'))
    styles.add(ParagraphStyle(name='HeaderBold', fontSize=12, fontName='Helvetica-Bold'))

    story = []

    # Titre
    story.append(Paragraph("PACKING LIST", styles['TitleBold']))
    story.append(Spacer(1, 0.8*cm))

    # Infos en-tête
    header_data = [
        ["Invoice No:", packing.invoice_no, "Date:", packing.date.strftime('%d/%m/%Y')],
        ["Bill To:", packing.bill_to, "Ship To:", packing.ship_to],
        ["Contact:", f"{packing.contact_name} - Tel: {packing.contact_phone}", "", ""],
    ]
    header_table = Table(header_data, colWidths=[3*cm, 6*cm, 3*cm, 6*cm])
    header_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (0,-1), colors.lightgrey),
        ('BACKGROUND', (2,0), (2,-1), colors.lightgrey),
        ('GRID', (0,0), (-1,-1), 0.5, colors.grey),
        ('FONTNAME', (0,0), (-1,-1), 'Helvetica'),
        ('FONTNAME', (0,0), (0,-1), 'Helvetica-Bold'),
        ('FONTNAME', (2,0), (2,-1), 'Helvetica-Bold'),
        ('ALIGN', (1,0), (1,-1), 'LEFT'),
        ('ALIGN', (3,0), (3,-1), 'LEFT'),
    ]))
    story.append(header_table)
    story.append(Spacer(1, 1*cm))

    # Tableau des items
    item_data = [["Carton No.", "Product No.", "Product Description", "Specs", "Qty", ""]]
    for item in packing.items:
        check = "✓" if item.checked else "✗"
        item_data.append([
            item.carton_no,
            item.product_no,
            item.description,
            item.specs or "-",
            str(item.qty),
            check
        ])

    # Totaux
    item_data.append(["", "", "", "Total:", str(packing.total_items), ""])

    item_table = Table(item_data, colWidths=[2.2*cm, 3*cm, 7*cm, 2*cm, 1.5*cm, 1.3*cm])
    item_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.grey),
        ('TEXTCOLOR', (0,0), (-1,0), colors.whitesmoke),
        ('GRID', (0,0), (-1,-1), 0.5, colors.black),
        ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('ALIGN', (2,1), (2,-2), 'LEFT'),
        ('ALIGN', (4,0), (4,-1), 'CENTER'),
        ('FONTNAME', (0,-1), (-1,-1), 'Helvetica-Bold'),
        ('BACKGROUND', (3,-1), (5,-1), colors.lightgrey),
    ]))
    story.append(item_table)
    story.append(Spacer(1, 2*cm))

    # Note cartons
    story.append(Paragraph(f"Number of Cartons: <b>{packing.number_of_cartons} CTNS ONLY</b>", styles['HeaderBold']))

    doc.build(story)

    # Suppression ancien PDF
    if packing.pdf_filename and packing.pdf_filename != filename:
        old_path = os.path.join(app.config['UPLOAD_FOLDER'], packing.pdf_filename)
        if os.path.exists(old_path):
            os.remove(old_path)

    return filename
# ====================== CRÉATION TABLES + MIGRATION + ADMIN ======================
with app.app_context():
    db.create_all()

    # Migration colonne phone
    import sqlite3
    db_uri = app.config['SQLALCHEMY_DATABASE_URI']
    db_path = db_uri[10:] if db_uri.startswith('sqlite:///') else 'maintenance.db'

    if os.path.exists(db_path):
        try:
            conn = sqlite3.connect(db_path)
            cursor = conn.cursor()
            cursor.execute("PRAGMA table_info(lab)")
            columns = [col[1] for col in cursor.fetchall()]
            if 'phone' not in columns:
                print("Migration : Ajout colonne 'phone'...")
                cursor.execute("ALTER TABLE lab ADD COLUMN phone VARCHAR(20)")
                conn.commit()
                print("✓ Colonne 'phone' ajoutée.")
            conn.close()
        except Exception as e:
            print(f"Erreur migration : {e}")

    # Admin par défaut
    if not User.query.filter_by(is_admin=True).first():
        admin = User(username='admin', is_admin=True)
        db.session.add(admin)
        db.session.commit()
        print(f"✅ Admin créé : {admin.username}")

# ====================== FONCTIONS UTILITAIRES ======================
def send_whatsapp(to_phone, message):
    if not all([to_phone, account_sid, auth_token, twilio_whatsapp_number]):
        return
    try:
        client = Client(account_sid, auth_token)
        client.messages.create(
            from_=f'whatsapp:{twilio_whatsapp_number}',
            body=message,
            to=f'whatsapp:{to_phone}'
        )
    except Exception as e:
        print(f"Erreur WhatsApp : {e}")

def log_history(maintenance_id, action, details=""):
    try:
        h = History(action=action, maintenance_id=maintenance_id, details=details)
        db.session.add(h)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        print(f"Log préventive échoué : {e}")

def log_history_curative(maintenance_id, action, details=""):
    try:
        h = HistoryCurative(action=action, maintenance_id=maintenance_id, details=details)
        db.session.add(h)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        print(f"Log curative échoué : {e}")

# ====================== NOTIFICATIONS PRÉVENTIVES ======================
def check_notifications():
    time.sleep(15)
    while True:
        try:
            with app.app_context():
                today = datetime.now(timezone.utc).date()
                target = today + timedelta(days=2)
                alerts = PreventiveMaintenance.query.filter(
                    PreventiveMaintenance.next_maintenance == target
                ).options(joinedload(PreventiveMaintenance.lab)).all()
                for m in alerts:
                    if m.lab.phone:
                        send_whatsapp(m.lab.phone,
                            f"Rappel : Maintenance préventive dans 2 jours\n"
                            f"Machine : {m.description}\n"
                            f"Date : {m.next_maintenance.strftime('%d/%m/%Y')}\n"
                            f"Labo : {m.lab.name}")
        except Exception as e:
            print(f"Erreur notification : {e}")
        time.sleep(86400)

threading.Thread(target=check_notifications, daemon=True).start()

# ====================== CHECKLISTS ======================
checklist1800 = [
    'Cleaning Fans', 'Cleaning Radiator cleaning', 'Add Cooling Water (1 Liter)', 'Cleaning Big Filter',
    'Cleaning small filter', 'Cleaning Aspiration Needle', 'Cleaning Dispensing Needle', 'Cleaning Waste Aspiration Needle',
    'Cleaning & Lubricate 8 Peristaltic Pump', 'Cleaning Stirrer Tube', 'Cleaning Magnet Tube Place',
    'Changed the Positioning of the Magnet Tube', 'Cleaning Reagent Carousel', 'Cleaning RV Sensor in RV Tube',
    'Cleaning RV Sensor in Magnetic Separation', 'Cleaning RV Component', 'Cleaning the Waste and Tank of 2 Liter Waste Tank',
    'Cleaning the Fluss & Tank of 10 Liter Waste Tank', 'Cleaning of the Pre-Trigger Heater', 'Cleaning of the Trigger Heater',
    'Cleaning the Interior Pump', 'Cleaning the external Filter', 'Cleaning the Sample Rotor & Washing Pool',
    'Cleaning the Solid Waste Container', 'Cleaning & Lubricate of the Sample Rack Carrier', 'Cleaning the Gripper',
    'General Cleaning From Inside & Outside', 'Check Performance', 'Measure the volume of Dispensing Needle',
    'Check the aspiration Needle', 'Measure the Pre-Trigger Volume', 'Measure the Trigger Volume'
]

checklist1200 = [
    'Cleaning Fans', 'Cleaning Radiator', 'Add Cooling Water', 'Cleaning Air Filter',
    'Cleaning Reaction Cuvettes', 'Cleaning Needle (Sample & Reagent)', 'Cleaning Mixer',
    'Cleaning Wash Station', 'Check Pump Performance', 'Replace Waste Liquid Tube (if needed)'
]

spareParts = [
    'Replacement Cooling water', 'Replacement Magnet Tube', 'Replacement Big Filter',
    'Replacement Small Filter', 'Change Dispensing Needle 1', 'Change Dispensing Needle 2',
    'Change Dispensing Needle 3 Pro', 'Change Aspiration Needle 1', 'Change Aspiration Needle 2',
    'Change Washing Pool'
]

def populate_checklist(maintenance_id, machine_type):
    machine_type = str(machine_type).strip()
    items = []
    if machine_type == '1800':
        items = [
            {'no': i, 'description': d, 'item_type': 'maintenance', 'checked': False}
            for i, d in enumerate(checklist1800, 1)
        ] + [
            {'no': i, 'description': d, 'item_type': 'spare', 'checked': False}
            for i, d in enumerate(spareParts, 1)
        ]
    elif machine_type == '1200':
        items = [
            {'no': i, 'description': d, 'item_type': 'maintenance', 'checked': False}
            for i, d in enumerate(checklist1200, 1)
        ]

    if not items:
        return
    try:
        for item in items:
            ci = ChecklistItem(
                maintenance_id=maintenance_id,
                item_type=item['item_type'],
                no=item['no'],
                description=item['description'],
                checked=False
            )
            db.session.add(ci)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        print(f"Erreur checklist : {e}")

# ====================== GÉNÉRATION PDF ======================
def generate_preventive_pdf(maintenance):
    filename = f"preventive_{maintenance.id}_{int(time.time())}.pdf"
    filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    doc = SimpleDocTemplate(filepath, pagesize=A4, topMargin=1*cm, bottomMargin=1*cm)
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(name='TitleBold', fontSize=16, alignment=1, spaceAfter=20, fontName='Helvetica-Bold'))
    styles.add(ParagraphStyle(name='Header', fontSize=12, alignment=1, spaceAfter=10))

    story = []
    story.append(Paragraph("FICHE DE MAINTENANCE PRÉVENTIVE", styles['TitleBold']))
    story.append(Spacer(1, 0.5*cm))

    data = [
        ["Laboratoire :", f"{maintenance.lab.name} ({maintenance.lab.code})"],
        ["Machine :", maintenance.description],
        ["N° Série :", maintenance.serial_number],
        ["Type :", f"YHLO {maintenance.machine_type}"],
        ["Date prévue :", maintenance.next_maintenance.strftime('%d/%m/%Y')],
        ["Statut :", maintenance.status.capitalize()],
        ["Date réalisation :", maintenance.technician_date.strftime('%d/%m/%Y') if maintenance.technician_date else "En attente"],
    ]

    table = Table(data, colWidths=[4*cm, 12*cm])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (0,-1), colors.lightgrey),
        ('GRID', (0,0), (-1,-1), 0.5, colors.grey),
        ('FONTNAME', (0,0), (0,-1), 'Helvetica-Bold')
    ]))
    story.append(table)
    story.append(Spacer(1, 1*cm))

    story.append(Paragraph("Checklist des opérations", styles['Header']))
    checklist_data = [["N°", "Description", "OK", "Notes"]]
    for item in sorted(maintenance.checklists, key=lambda x: (x.item_type, x.no)):
        checklist_data.append([str(item.no), item.description, "✓" if item.checked else "✗", item.notes or "-"])

    checklist_table = Table(checklist_data, colWidths=[1.5*cm, 9*cm, 1.5*cm, 5*cm])
    checklist_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.grey),
        ('TEXTCOLOR', (0,0), (-1,0), colors.whitesmoke),
        ('GRID', (0,0), (-1,-1), 0.5, colors.black),
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('ALIGN', (1,1), (1,-1), 'LEFT'),
        ('ALIGN', (3,1), (3,-1), 'LEFT'),
    ]))
    story.append(checklist_table)
    story.append(Spacer(1, 2*cm))

    story.append(Paragraph("Signatures", styles['Header']))
    sig_data = [
        ["Technicien :", maintenance.technician_name or "________________________", "", "Superviseur :", maintenance.supervisor_name or "________________________"],
        ["Date :", maintenance.technician_date.strftime('%d/%m/%Y') if maintenance.technician_date else "____/____/______", "", "Date :", maintenance.supervisor_date.strftime('%d/%m/%Y') if maintenance.supervisor_date else "____/____/______"],
    ]
    sig_table = Table(sig_data, colWidths=[3*cm, 6*cm, 1*cm, 3*cm, 6*cm])
    sig_table.setStyle(TableStyle([
        ('GRID', (1,0), (1,1), 0.5, colors.black),
        ('GRID', (4,0), (4,1), 0.5, colors.black),
        ('LINEBELOW', (1,0), (1,0), 1, colors.black),
        ('LINEBELOW', (4,0), (4,0), 1, colors.black),
    ]))
    story.append(sig_table)

    doc.build(story)

    if maintenance.pdf_filename and maintenance.pdf_filename != filename:
        old = os.path.join(app.config['UPLOAD_FOLDER'], maintenance.pdf_filename)
        if os.path.exists(old):
            os.remove(old)

    return filename

def generate_curative_pdf(maintenance):
    filename = f"curative_{maintenance.id}_{int(time.time())}.pdf"
    filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)

    doc = SimpleDocTemplate(filepath, pagesize=A4, topMargin=1*cm, bottomMargin=1*cm)
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(name='TitleBold', fontSize=16, alignment=1, spaceAfter=20, fontName='Helvetica-Bold'))
    styles.add(ParagraphStyle(name='Header', fontSize=12, alignment=1, spaceAfter=10))

    story = []
    story.append(Paragraph("FICHE D'INTERVENTION CURATIVE", styles['TitleBold']))
    story.append(Spacer(1, 0.5*cm))

    duration = "En cours"
    if maintenance.start_time and maintenance.end_time:
        delta = maintenance.end_time - maintenance.start_time
        hours, remainder = divmod(delta.seconds, 3600)
        minutes = remainder // 60
        duration = f"{hours}h {minutes}min"

    data = [
        ["Laboratoire :", f"{maintenance.lab.name} ({maintenance.lab.code})"],
        ["Machine :", maintenance.description],
        ["N° Série :", maintenance.serial_number],
        ["Type :", maintenance.machine_type or "Non spécifié"],
        ["Catégorie de panne :", maintenance.category.capitalize()],
        ["Date intervention :", maintenance.intervention_date.strftime('%d/%m/%Y') if maintenance.intervention_date else "Non définie"],
        ["Heure début :", maintenance.start_time.strftime('%H:%M') if maintenance.start_time else "Non démarrée"],
        ["Heure fin :", maintenance.end_time.strftime('%H:%M') if maintenance.end_time else "En cours"],
        ["Durée :", duration],
        ["Statut :", maintenance.status.capitalize()],
    ]

    table = Table(data, colWidths=[5*cm, 11*cm])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (0,-1), colors.lightgrey),
        ('GRID', (0,0), (-1,-1), 0.5, colors.grey),
        ('FONTNAME', (0,0), (0,-1), 'Helvetica-Bold'),
    ]))
    story.append(table)
    story.append(Spacer(1, 1*cm))

    details = getattr(maintenance, f'details_{maintenance.category}') or "Aucun détail saisi."
    story.append(Paragraph("Description de la panne et intervention réalisée", styles['Header']))
    story.append(Paragraph(details.replace('\n', '<br/>'), getSampleStyleSheet()['Normal']))
    story.append(Spacer(1, 2*cm))

    story.append(Paragraph("Signature du technicien", styles['Header']))
    sig_data = [
        ["Technicien :", maintenance.technician_name or "________________________"],
        ["Date :", maintenance.technician_date.strftime('%d/%m/%Y') if maintenance.technician_date else "____/____/______"],
    ]
    sig_table = Table(sig_data, colWidths=[3*cm, 10*cm])
    sig_table.setStyle(TableStyle([
        ('GRID', (1,0), (1,1), 0.5, colors.black),
        ('LINEBELOW', (1,0), (1,0), 1, colors.black),
    ]))
    story.append(sig_table)

    doc.build(story)

    if maintenance.pdf_filename and maintenance.pdf_filename != filename:
        old = os.path.join(app.config['UPLOAD_FOLDER'], maintenance.pdf_filename)
        if os.path.exists(old):
            os.remove(old)

    return filename

# ====================== ROUTES ======================
@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'ok', 'message': 'Backend YHLO prêt'}), 200

@app.route('/uploads/<path:filename>')
def uploaded_file(filename):
    try:
        return send_from_directory(app.config['UPLOAD_FOLDER'], filename)
    except FileNotFoundError:
        return jsonify({'error': 'Fichier non trouvé'}), 404


# ====================== ROUTES PACKING LIST ======================

@app.route('/packing', methods=['GET'])
def get_packing_lists():
    packings = PackingList.query.order_by(PackingList.date.desc()).all()
    return jsonify([{
        'id': p.id,
        'invoice_no': p.invoice_no,
        'bill_to': p.bill_to,
        'ship_to': p.ship_to,
        'contact_name': p.contact_name,
        'contact_phone': p.contact_phone,
        'date': str(p.date),
        'total_items': p.total_items,
        'number_of_cartons': p.number_of_cartons,
        'pdf_filename': p.pdf_filename,
    } for p in packings])


@app.route('/packing/<int:p_id>', methods=['GET'])
def get_packing(p_id):
    packing = PackingList.query.options(joinedload(PackingList.items)).get_or_404(p_id)
    items = [{
        'id': i.id,
        'carton_no': i.carton_no,
        'product_no': i.product_no,
        'description': i.description,
        'specs': i.specs,
        'qty': i.qty,
        'checked': i.checked
    } for i in packing.items]

    return jsonify({
        'id': packing.id,
        'invoice_no': packing.invoice_no,
        'bill_to': packing.bill_to,
        'ship_to': packing.ship_to,
        'contact_name': packing.contact_name,
        'contact_phone': packing.contact_phone,
        'date': str(packing.date),
        'total_items': packing.total_items,
        'number_of_cartons': packing.number_of_cartons,
        'pdf_filename': packing.pdf_filename,
        'items': items
    })


@app.route('/packing', methods=['POST'])
def create_packing():
    data = request.get_json()
    required = ['invoice_no', 'bill_to', 'ship_to', 'contact_name', 'contact_phone', 'number_of_cartons', 'items']
    missing = [k for k in required if k not in data or not data[k]]
    if missing:
        return jsonify({'error': f'Champs manquants: {", ".join(missing)}'}), 400

    if not isinstance(data['items'], list) or len(data['items']) == 0:
        return jsonify({'error': 'Au moins un article requis'}), 400

    packing = PackingList(
        invoice_no=data['invoice_no'].strip(),
        bill_to=data['bill_to'].strip(),
        ship_to=data['ship_to'].strip(),
        contact_name=data['contact_name'].strip(),
        contact_phone=data['contact_phone'].strip(),
        number_of_cartons=int(data['number_of_cartons']),
        date=datetime.strptime(data.get('date', datetime.utcnow().date().isoformat()), '%Y-%m-%d').date()
    )

    total = 0
    for item_data in data['items']:
        item = PackingItem(
            carton_no=item_data.get('carton_no', 'No.1'),
            product_no=item_data['product_no'].strip(),
            description=item_data['description'].strip(),
            specs=item_data.get('specs', '').strip() or None,
            qty=int(item_data['qty']),
            checked=item_data.get('checked', True)
        )
        packing.items.append(item)
        total += item.qty

    packing.total_items = total

    db.session.add(packing)
    db.session.flush()

    pdf_filename = generate_packing_pdf(packing)
    packing.pdf_filename = pdf_filename
    db.session.commit()

    return jsonify({
        'id': packing.id,
        'message': 'Packing list créée avec succès',
        'pdf_generated': True
    }), 201


@app.route('/packing/<int:p_id>', methods=['PUT'])
def update_packing(p_id):
    packing = PackingList.query.get_or_404(p_id)
    data = request.get_json()

    if 'invoice_no' in data:
        packing.invoice_no = data['invoice_no'].strip()
    if 'bill_to' in data:
        packing.bill_to = data['bill_to'].strip()
    if 'ship_to' in data:
        packing.ship_to = data['ship_to'].strip()
    if 'contact_name' in data:
        packing.contact_name = data['contact_name'].strip()
    if 'contact_phone' in data:
        packing.contact_phone = data['contact_phone'].strip()
    if 'number_of_cartons' in data:
        packing.number_of_cartons = int(data['number_of_cartons'])
    if 'date' in data:
        packing.date = datetime.strptime(data['date'], '%Y-%m-%d').date()

    # Mise à jour des items (on supprime les anciens et recrée)
    if 'items' in data:
        # Supprimer anciens items
        for item in packing.items:
            db.session.delete(item)
        packing.items = []

        total = 0
        for item_data in data['items']:
            item = PackingItem(
                carton_no=item_data.get('carton_no', 'No.1'),
                product_no=item_data['product_no'].strip(),
                description=item_data['description'].strip(),
                specs=item_data.get('specs', '').strip() or None,
                qty=int(item_data['qty']),
                checked=item_data.get('checked', True)
            )
            packing.items.append(item)
            total += item.qty
        packing.total_items = total

    # Régénérer le PDF
    new_pdf = generate_packing_pdf(packing)
    packing.pdf_filename = new_pdf

    db.session.commit()
    return jsonify({'message': 'Packing list mise à jour', 'pdf_regenerated': True})


@app.route('/packing/<int:p_id>', methods=['DELETE'])
def delete_packing(p_id):
    packing = PackingList.query.get_or_404(p_id)

    if packing.pdf_filename:
        pdf_path = os.path.join(app.config['UPLOAD_FOLDER'], packing.pdf_filename)
        if os.path.exists(pdf_path):
            os.remove(pdf_path)

    db.session.delete(packing)
    db.session.commit()
    return jsonify({'message': 'Packing list supprimée avec succès'})
# === Labs ===
@app.route('/labs', methods=['POST'])
def create_lab():
    data = request.get_json()
    required = ['name', 'code', 'day', 'date']
    missing = [k for k in required if k not in data or not data[k]]
    if missing:
        return jsonify({'error': f'Champs manquants: {", ".join(missing)}'}), 400
    if Lab.query.filter_by(code=data['code'].strip().upper()).first():
        return jsonify({'error': 'Code déjà utilisé'}), 400
    lab = Lab(
        name=data['name'].strip(),
        code=data['code'].strip().upper(),
        day=data['day'].strip(),
        date=datetime.strptime(data['date'], '%Y-%m-%d').date(),
        phone=data.get('phone', '').strip() or None
    )
    db.session.add(lab)
    db.session.commit()
    return jsonify({'id': lab.id, 'name': lab.name, 'code': lab.code, 'day': lab.day, 'date': str(lab.date), 'phone': lab.phone}), 201

@app.route('/labs', methods=['GET'])
def get_labs():
    labs = Lab.query.all()
    return jsonify([{
        'id': l.id, 'name': l.name, 'code': l.code, 'day': l.day, 'date': str(l.date), 'phone': l.phone
    } for l in labs])

@app.route('/labs/options', methods=['GET'])
def get_labs_options():
    labs = Lab.query.order_by(Lab.name).all()
    return jsonify([{'value': l.id, 'label': f"{l.name} ({l.code})"} for l in labs])

@app.route('/labs/<int:lab_id>/history', methods=['GET'])
def get_lab_history(lab_id):
    lab = Lab.query.get_or_404(lab_id)
    history_entries = []

    for m in PreventiveMaintenance.query.filter_by(lab_id=lab_id).options(joinedload(PreventiveMaintenance.histories)).all():
        for h in m.histories:
            history_entries.append({
                'maintenance_id': m.id,
                'serial_number': m.serial_number,
                'machine_type': m.machine_type,
                'action': h.action,
                'details': h.details or '',
                'timestamp': h.timestamp.isoformat(),
                'next_maintenance': str(m.next_maintenance),
                'status': m.status,
                'type': 'préventive'
            })

    for m in CurativeMaintenance.query.filter_by(lab_id=lab_id).options(joinedload(CurativeMaintenance.histories)).all():
        for h in m.histories:
            history_entries.append({
                'maintenance_id': m.id,
                'serial_number': m.serial_number,
                'machine_type': m.machine_type,
                'action': h.action,
                'details': h.details or '',
                'timestamp': h.timestamp.isoformat(),
                'next_maintenance': 'N/A',
                'status': m.status,
                'type': 'curative'
            })

    history_entries.sort(key=lambda x: x['timestamp'], reverse=True)

    return jsonify({
        'lab_name': lab.name,
        'lab_code': lab.code,
        'history': history_entries
    })
# === Labs - Update & Delete ===

@app.route('/labs/<int:lab_id>', methods=['PUT'])
def update_lab(lab_id):
    lab = Lab.query.get_or_404(lab_id)
    data = request.get_json()

    if not data:
        return jsonify({'error': 'Aucune donnée fournie'}), 400

    # Champs modifiables
    if 'name' in data:
        lab.name = data['name'].strip()
    if 'code' in data:
        new_code = data['code'].strip().upper()
        # Vérifier l'unicité du code (sauf pour le labo actuel)
        existing = Lab.query.filter(Lab.code == new_code, Lab.id != lab_id).first()
        if existing:
            return jsonify({'error': 'Ce code est déjà utilisé par un autre laboratoire'}), 400
        lab.code = new_code
    if 'day' in data:
        lab.day = data['day'].strip()
    if 'date' in data:
        try:
            lab.date = datetime.strptime(data['date'], '%Y-%m-%d').date()
        except ValueError:
            return jsonify({'error': 'Format de date invalide (YYYY-MM-DD attendu)'}), 400
    if 'phone' in data:
        phone = data['phone'].strip()
        lab.phone = phone if phone else None

    try:
        db.session.commit()
        return jsonify({
            'message': 'Laboratoire mis à jour avec succès',
            'lab': {
                'id': lab.id,
                'name': lab.name,
                'code': lab.code,
                'day': lab.day,
                'date': str(lab.date),
                'phone': lab.phone
            }
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Erreur lors de la mise à jour'}), 500


@app.route('/labs/<int:lab_id>', methods=['DELETE'])
def delete_lab(lab_id):
    lab = Lab.query.get_or_404(lab_id)

    # Vérifier s'il y a des maintenances associées (préventives ou curatives)
    preventive_count = PreventiveMaintenance.query.filter_by(lab_id=lab_id).count()
    curative_count = CurativeMaintenance.query.filter_by(lab_id=lab_id).count()

    if preventive_count > 0 or curative_count > 0:
        return jsonify({
            'error': 'Impossible de supprimer le laboratoire : des maintenances (préventives ou curatives) y sont associées.'
        }), 400

    try:
        db.session.delete(lab)
        db.session.commit()
        return jsonify({'message': 'Laboratoire supprimé avec succès'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Erreur lors de la suppression'}), 500
# === Préventives ===
@app.route('/maintenances', methods=['POST'])
def create_maintenance():
    try:
        code = request.form.get('code', '').strip().upper() or None
        description = request.form.get('description', '').strip()
        serial_number = request.form.get('serial_number', '').strip()
        lab_id = int(request.form.get('lab_id'))
        machine_type = request.form.get('machine_type', '').strip()
        next_maintenance = datetime.strptime(request.form.get('next_maintenance'), '%Y-%m-%d').date()

        if not all([description, serial_number, machine_type]):
            return jsonify({'error': 'Champs obligatoires manquants'}), 400

        if machine_type not in ['1800', '1200']:
            return jsonify({'error': 'Type de machine invalide'}), 400

        lab = Lab.query.get_or_404(lab_id)

        m = PreventiveMaintenance(
            code=code,
            description=description,
            serial_number=serial_number,
            lab_id=lab_id,
            machine_type=machine_type,
            next_maintenance=next_maintenance,
            status='planifier'
        )
        db.session.add(m)
        db.session.flush()

        populate_checklist(m.id, machine_type)

        db.session.commit()
        log_history(m.id, 'créée')

        pdf_filename = generate_preventive_pdf(m)
        m.pdf_filename = pdf_filename
        db.session.commit()

        if lab.phone:
            send_whatsapp(lab.phone, f"Maintenance préventive enregistrée pour {description} au labo {lab.name}. Date prévue : {next_maintenance.strftime('%d/%m/%Y')}")

        return jsonify({'id': m.id, 'pdf_generated': True}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/maintenances', methods=['GET'])
def list_maintenances():
    lab_id = request.args.get('lab_id', type=int)
    query = PreventiveMaintenance.query.options(joinedload(PreventiveMaintenance.lab))
    if lab_id:
        query = query.filter(PreventiveMaintenance.lab_id == lab_id)
    ms = query.all()
    return jsonify([{
        'id': m.id,
        'code': m.code or '',
        'description': m.description,
        'serial_number': m.serial_number,
        'lab': f"{m.lab.name} ({m.lab.code})",
        'lab_id': m.lab_id,
        'machine_type': m.machine_type,
        'status': m.status,
        'next_maintenance': str(m.next_maintenance),
        'pdf_filename': m.pdf_filename,
    } for m in ms])
@app.route('/maintenances/<int:m_id>', methods=['GET'])
def get_maintenance(m_id):
    m = PreventiveMaintenance.query.options(
        joinedload(PreventiveMaintenance.lab),
        joinedload(PreventiveMaintenance.checklists)
    ).get_or_404(m_id)

    checklists = [
        {
            'id': ci.id,
            'item_type': ci.item_type,
            'no': ci.no,
            'description': ci.description,
            'checked': ci.checked,
            'notes': ci.notes or ''
        } for ci in m.checklists
    ]

    return jsonify({
        'id': m.id,
        'code': m.code or '',
        'description': m.description,
        'serial_number': m.serial_number,
        'lab_id': m.lab_id,
        'lab_name': m.lab.name,
        'lab_code': m.lab.code,
        'machine_type': m.machine_type,
        'status': m.status,
        'next_maintenance': str(m.next_maintenance),
        'pdf_filename': m.pdf_filename,
        'technician_name': m.technician_name,
        'technician_date': str(m.technician_date) if m.technician_date else None,
        'supervisor_name': m.supervisor_name,
        'supervisor_date': str(m.supervisor_date) if m.supervisor_date else None,
        'checklists': checklists
    })
# === Curatives ===
@app.route('/curative/categories', methods=['GET'])
def get_curative_categories():
    categories = [
        {'value': 'electronique', 'label': 'Électronique'},
        {'value': 'electrique', 'label': 'Électrique'},
        {'value': 'informatique', 'label': 'Informatique'},
        {'value': 'mecanique', 'label': 'Mécanique'},
        {'value': 'hydraulique', 'label': 'Hydraulique'},
        {'value': 'autre', 'label': 'Autre'}
    ]
    return jsonify({'categories': categories})

@app.route('/curative', methods=['GET'])
def list_curative():
    lab_id = request.args.get('lab_id', type=int)
    query = CurativeMaintenance.query.options(joinedload(CurativeMaintenance.lab))
    if lab_id:
        query = query.filter(CurativeMaintenance.lab_id == lab_id)
    ms = query.order_by(CurativeMaintenance.created_at.desc()).all()
    return jsonify([{
        'id': m.id,
        'code': m.code or '',
        'description': m.description,
        'serial_number': m.serial_number,
        'lab': f"{m.lab.name} ({m.lab.code})",
        'lab_id': m.lab_id,
        'machine_type': m.machine_type,
        'category': m.category,
        'intervention_date': str(m.intervention_date) if m.intervention_date else None,
        'status': m.status,
        'pdf_filename': m.pdf_filename,
        'created_at': m.created_at.strftime('%d/%m/%Y %H:%M'),
    } for m in ms])

@app.route('/curative/<int:m_id>/history', methods=['GET'])
def get_curative_history(m_id):
    CurativeMaintenance.query.get_or_404(m_id)
    histories = HistoryCurative.query.filter_by(maintenance_id=m_id).order_by(HistoryCurative.timestamp.desc()).all()
    return jsonify([{
        'action': h.action,
        'details': h.details or '',
        'date': h.timestamp.isoformat()
    } for h in histories])

@app.route('/curative', methods=['POST'])
def create_curative():
    try:
        if request.is_json:
            data = request.get_json()
        else:
            data = request.form.to_dict()

        required = ['description', 'serial_number', 'lab_id', 'machine_type', 'category']
        for field in required:
            if field not in data or not data.get(field):
                return jsonify({'error': f'Champ manquant : {field}'}), 400

        lab_id = int(data['lab_id'])
        category = data['category'].lower().strip()
        if category not in ALLOWED_CATEGORIES:
            return jsonify({'error': 'Catégorie invalide'}), 400

        lab = Lab.query.get_or_404(lab_id)

        m = CurativeMaintenance(
            code=data.get('code', '').strip().upper() or None,
            description=data['description'].strip(),
            serial_number=data['serial_number'].strip(),
            lab_id=lab_id,
            machine_type=data['machine_type'].strip(),
            category=category,
            status='en_cours'
        )

        details = data.get('details', '').strip()
        if details:
            setattr(m, f'details_{category}', details)

        db.session.add(m)
        db.session.flush()

        pdf_filename = generate_curative_pdf(m)
        m.pdf_filename = pdf_filename

        db.session.commit()
        log_history_curative(m.id, 'créée')

        if lab.phone:
            send_whatsapp(lab.phone,
                f"Intervention curative créée\n"
                f"Machine : {m.description}\n"
                f"N° série : {m.serial_number}\n"
                f"Labo : {lab.name} ({lab.code})")

        return jsonify({
            'id': m.id,
            'message': 'Maintenance curative créée',
            'pdf_generated': True
        }), 201

    except Exception as e:
        db.session.rollback()
        print(f"Erreur création curative : {e}")
        return jsonify({'error': 'Erreur serveur'}), 500

# === CRUD Curatives ===
@app.route('/curative/<int:m_id>', methods=['GET'])
def get_curative(m_id):
    m = CurativeMaintenance.query.options(joinedload(CurativeMaintenance.lab)).get_or_404(m_id)
    return jsonify({
        'id': m.id,
        'code': m.code or '',
        'description': m.description,
        'serial_number': m.serial_number,
        'lab_id': m.lab_id,
        'lab_name': m.lab.name,
        'lab_code': m.lab.code,
        'machine_type': m.machine_type,
        'category': m.category,
        'details': getattr(m, f'details_{m.category}') or '',
        'intervention_date': str(m.intervention_date) if m.intervention_date else None,
        'start_time': m.start_time.isoformat() if m.start_time else None,
        'end_time': m.end_time.isoformat() if m.end_time else None,
        'status': m.status,
        'technician_name': m.technician_name,
        'technician_date': str(m.technician_date) if m.technician_date else None,
        'pdf_filename': m.pdf_filename,
        'created_at': m.created_at.isoformat()
    })

@app.route('/curative/<int:m_id>', methods=['PUT'])
def update_curative(m_id):
    m = CurativeMaintenance.query.get_or_404(m_id)
    data = request.form
    regenerate_pdf = False

    if 'code' in data:
        m.code = data.get('code').strip().upper() or None
        regenerate_pdf = True
    if 'description' in data:
        m.description = data.get('description').strip()
        regenerate_pdf = True
    if 'serial_number' in data:
        m.serial_number = data.get('serial_number').strip()
        regenerate_pdf = True
    if 'machine_type' in data:
        m.machine_type = data.get('machine_type')
        regenerate_pdf = True
    if 'category' in data:
        new_cat = data.get('category').lower()
        if new_cat in ALLOWED_CATEGORIES and new_cat != m.category:
            m.category = new_cat
            regenerate_pdf = True
    if 'details' in data:
        current = getattr(m, f'details_{m.category}') or ""
        if data.get('details').strip() != current:
            setattr(m, f'details_{m.category}', data.get('details').strip())
            regenerate_pdf = True
    if 'intervention_date' in data:
        date_str = data.get('intervention_date')
        m.intervention_date = datetime.strptime(date_str, '%Y-%m-%d').date() if date_str else None
        regenerate_pdf = True
    if 'status' in data:
        old_status = m.status
        m.status = data.get('status')
        if m.status == 'terminée' and old_status != 'terminée':
            m.end_time = datetime.now(timezone.utc)
            log_history_curative(m_id, 'terminée')
            regenerate_pdf = True
        elif m.status != old_status:
            log_history_curative(m_id, 'statut changé', f"De '{old_status}' à '{m.status}'")
            regenerate_pdf = True
    if 'technician_name' in data:
        m.technician_name = data.get('technician_name').strip() or None
        regenerate_pdf = True
    if 'technician_date' in data:
        date_str = data.get('technician_date')
        m.technician_date = datetime.strptime(date_str, '%Y-%m-%d').date() if date_str else None
        regenerate_pdf = True

    if 'pdf' in request.files and request.files['pdf'].filename:
        file = request.files['pdf']
        filename = secure_filename(file.filename)
        file.save(os.path.join(app.config['UPLOAD_FOLDER'], filename))
        if m.pdf_filename and os.path.exists(os.path.join(app.config['UPLOAD_FOLDER'], m.pdf_filename)):
            os.remove(os.path.join(app.config['UPLOAD_FOLDER'], m.pdf_filename))
        m.pdf_filename = filename
        log_history_curative(m_id, 'pdf remplacé', filename)
    elif regenerate_pdf:
        new_pdf = generate_curative_pdf(m)
        m.pdf_filename = new_pdf

    m.last_update = datetime.utcnow()
    db.session.commit()
    log_history_curative(m_id, 'modifiée')
    return jsonify({'message': 'Maintenance curative mise à jour', 'pdf_regenerated': regenerate_pdf})

@app.route('/curative/<int:m_id>', methods=['DELETE'])
def delete_curative(m_id):
    m = CurativeMaintenance.query.get_or_404(m_id)
    if m.pdf_filename:
        pdf_path = os.path.join(app.config['UPLOAD_FOLDER'], m.pdf_filename)
        if os.path.exists(pdf_path):
            os.remove(pdf_path)
    db.session.delete(m)
    db.session.commit()
    return jsonify({'message': 'Maintenance curative supprimée'}), 200

# === Checklist ===
@app.route('/checklist/<int:ci_id>', methods=['PUT'])
def update_checklist_item(ci_id):
    ci = ChecklistItem.query.get_or_404(ci_id)
    data = request.get_json()

    updated = False
    if 'checked' in data:
        old = ci.checked
        ci.checked = bool(data['checked'])
        if ci.checked != old:
            updated = True
            action = 'coché' if ci.checked else 'décoché'
            log_history(ci.maintenance_id, f'item checklist {action}', f"Item {ci.no}: {ci.description}")

    if 'notes' in data and data['notes'] != (ci.notes or ""):
        ci.notes = data['notes'].strip() or None
        updated = True

    if updated:
        maintenance = PreventiveMaintenance.query.get(ci.maintenance_id)
        new_pdf = generate_preventive_pdf(maintenance)
        maintenance.pdf_filename = new_pdf
        db.session.commit()

    db.session.commit()
    return jsonify({
        'message': 'Item de checklist mis à jour',
        'id': ci.id,
        'checked': ci.checked,
        'notes': ci.notes,
        'pdf_regenerated': updated
    })

# ====================== LANCEMENT ======================
if __name__ == '__main__':
    print("\n" + "="*80)
    print("        YHLO MAINTENANCE APP – VERSION FINALE & CORRIGÉE")
    print("="*80)
    print("✅ Création curative fonctionnelle")
    print("✅ Gestion Content-Type flexible (JSON + form-data)")
    print("✅ PDF & WhatsApp automatiques")
    print("🚀 http://localhost:5000")
    print("="*80 + "\n")
    app.run(debug=True, host='0.0.0.0', port=5000)