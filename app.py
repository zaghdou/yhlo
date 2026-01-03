from flask import Flask, request, jsonify, send_from_directory, make_response
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.orm import joinedload
from datetime import datetime, timedelta
import threading
import time
from werkzeug.utils import secure_filename
import os
from functools import wraps
from io import BytesIO
# --- Pour le PDF ---
from reportlab.lib.pagesizes import A4
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib import colors

app = Flask(__name__)

# ====================== CONFIGURATION ======================
# === CORS ===
CORS(
    app,
    origins=["http://localhost:3000", "http://localhost:3001", "http://127.0.0.1:3000", "http://127.0.0.1:3001"],
    supports_credentials=True,
    allow_headers=["Content-Type", "User-ID", "Authorization"],
    methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"]
)

# === Base de données ===
app.config['SQLALCHEMY_DATABASE_URI'] = 'mysql+pymysql://root:root@localhost/maintenace_db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['UPLOAD_FOLDER'] = 'uploads'

if not os.path.exists(app.config['UPLOAD_FOLDER']):
    os.makedirs(app.config['UPLOAD_FOLDER'])

db = SQLAlchemy(app)

# ====================== MODELS ======================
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

class PreventiveMaintenance(db.Model):
    id = db.Column(db.Integer, primary_key=True)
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

# Création des tables + admin par défaut
with app.app_context():
    db.create_all()
    existing_admin = User.query.filter_by(is_admin=True).first()
    if not existing_admin:
        user_1 = User.query.get(1)
        if user_1:
            user_1.is_admin = True
            db.session.commit()
            print(f"✅ Utilisateur ID=1 ({user_1.username}) promu administrateur")
        else:
            try:
                admin = User(id=1, username='admin', is_admin=True)
                db.session.add(admin)
                db.session.commit()
                print("✅ Admin par défaut créé: ID=1, Username=admin")
            except Exception:
                db.session.rollback()
                admin = User(username='admin', is_admin=True)
                db.session.add(admin)
                db.session.commit()
                print(f"✅ Admin par défaut créé: ID={admin.id}, Username=admin")

# ====================== NOTIFICATIONS ======================
def send_notification(maintenance):
    print(f"\n=== ALERTE MAINTENANCE PRÉVENTIVE ===")
    print(f"ID: {maintenance.id} | Description: {maintenance.description}")
    print(f"Labo: {maintenance.lab.name} ({maintenance.lab.code}) | Date: {maintenance.next_maintenance}")
    print(f"Statut: {maintenance.status.upper()}")
    print("=====================================\n")

def check_notifications():
    while True:
        with app.app_context():
            today = datetime.utcnow().date()
            maintenances = PreventiveMaintenance.query.filter(
                PreventiveMaintenance.next_maintenance == today + timedelta(days=2)
            ).all()
            for m in maintenances:
                send_notification(m)
        time.sleep(86400)

threading.Thread(target=check_notifications, daemon=True).start()

# ====================== DÉCORATEUR ADMIN (désactivé pour tests) ======================
def admin_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        return f(*args, **kwargs)  # Désactivé pour tests CRUD
    return decorated

# ====================== HISTORIQUE ======================
def log_history(maintenance_id, action, details=""):
    try:
        history = History(action=action, maintenance_id=maintenance_id, details=details)
        db.session.add(history)
        db.session.commit()
    except Exception as e:
        print(f"⚠️ Erreur historique: {str(e)}")
        db.session.rollback()

# ====================== CHECKLIST ======================
def populate_checklist(maintenance_id, machine_type):
    if machine_type == '1800':
        maintenance_items = [
            {'no': i, 'description': desc, 'item_type': 'maintenance'}
            for i, desc in enumerate([
                'Cleaning Fans',
                'Cleaning Radiator cleaning',
                'Add Cooling Water (1 Liter)',
                'Cleaning Big Filter',
                'Cleaning small filter',
                'Cleaning Aspiration Needle',
                'Cleaning Dispensing Needle',
                'Cleaning Waste Aspiration Needle',
                'Cleaning & Lubricate 8 Peristaltic Pump',
                'Cleaning Stirrer Tube',
                'Cleaning Magnet Tube Place',
                'Changed the Positioning of the Magnet Tube',
                'Cleaning Reagent Carousel',
                'Cleaning RV Sensor in RV Tube',
                'Cleaning RV Sensor in Magnetic Separation',
                'Cleaning RV Component',
                'Cleaning the Waste and Tank of 2 Liter Waste Tank',
                'Cleaning the Fluss & Tank of 10 Liter Waste Tank',
                'Cleaning of the Pre-Trigger Heater',
                'Cleaning of the Trigger Heater',
                'Cleaning the Interior Pump',
                'Cleaning the external Filter',
                'Cleaning the Sample Rotor & Washing Pool',
                'Cleaning the Solid Waste Container',
                'Cleaning & Lubricate of the Sample Rack Carrier',
                'Cleaning the Gripper',
                'General Cleaning From Inside & Outside',
                'Check Performance',
                'Measure the volume of Dispensing Needle',
                'Check the aspiration Needle',
                'Measure the Pre-Trigger Volume',
                'Measure the Trigger Volume'
            ], 1)
        ]
        spare_items = [
            {'no': i, 'description': desc, 'item_type': 'spare'}
            for i, desc in enumerate([
                'Replacement Cooling water',
                'Replacement Magnet Tube',
                'Replacement Big Filter',
                'Replacement Small Filter',
                'Change Dispensing Needle 1',
                'Change Dispensing Needle 2',
                'Change Dispensing Needle 3 Pro',
                'Change Aspiration Needle 1',
                'Change Aspiration Needle 2',
                'Change Washing Pool'
            ], 1)
        ]
        items = maintenance_items + spare_items
    elif machine_type == '1200':
        items = [
            {'no': i, 'description': desc, 'item_type': 'maintenance'}
            for i, desc in enumerate([
                'Cleaning Fans',
                'Cleaning Radiator',
                'Add Cooling Water',
                'Cleaning Air Filter',
                'Cleaning Reaction Cuvettes',
                'Cleaning Needle (Sample & Reagent)',
                'Cleaning Mixer',
                'Cleaning Wash Station',
                'Check Pump Performance',
                'Replace Waste Liquid Tube (if needed)'
            ], 1)
        ]
    else:
        items = []

    for item in items:
        ci = ChecklistItem(maintenance_id=maintenance_id, **item)
        db.session.add(ci)
    db.session.commit()

# ====================== ROUTES ======================
@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'ok', 'message': 'Backend prêt pour YHLO Maintenance'}), 200

# === Labs ===
@app.route('/labs', methods=['POST'])
def create_lab():
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'Données JSON requises'}), 400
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
            date=datetime.strptime(data['date'], '%Y-%m-%d').date()
        )
        db.session.add(lab)
        db.session.commit()
        return jsonify({'id': lab.id, 'name': lab.name, 'code': lab.code, 'day': lab.day, 'date': str(lab.date)}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/labs', methods=['GET'])
def get_labs():
    labs = Lab.query.all()
    return jsonify([{
        'id': l.id,
        'name': l.name,
        'code': l.code,
        'day': l.day,
        'date': str(l.date)
    } for l in labs])

@app.route('/labs/options', methods=['GET'])
def get_labs_options():
    labs = Lab.query.order_by(Lab.name).all()
    return jsonify([{'value': l.id, 'label': f"{l.name} ({l.code})"} for l in labs])

@app.route('/labs/<int:lab_id>', methods=['GET', 'PUT', 'DELETE'])
def lab_detail(lab_id):
    lab = Lab.query.get_or_404(lab_id)
    if request.method == 'GET':
        return jsonify({'id': lab.id, 'name': lab.name, 'code': lab.code, 'day': lab.day, 'date': str(lab.date)})
    elif request.method == 'PUT':
        data = request.get_json()
        if 'name' in data:
            lab.name = data['name'].strip()
        if 'day' in data:
            lab.day = data['day'].strip()
        if 'date' in data:
            lab.date = datetime.strptime(data['date'], '%Y-%m-%d').date()
        if 'code' in data:
            new_code = data['code'].strip().upper()
            if Lab.query.filter_by(code=new_code).filter(Lab.id != lab_id).first():
                return jsonify({'error': 'Code déjà utilisé'}), 400
            lab.code = new_code
        db.session.commit()
        return jsonify({'message': 'Labo mis à jour'})
    elif request.method == 'DELETE':
        db.session.delete(lab)
        db.session.commit()
        return jsonify({'message': 'Labo supprimé'})

# === Maintenances ===
@app.route('/maintenances', methods=['POST'])
def create_maintenance():
    try:
        print(f"\n📝 POST /maintenances - Création d'une maintenance")
        print(f"   Form data: {dict(request.form)}")
        
        # Récupération et validation des champs obligatoires
        description = request.form.get('description', '').strip()
        serial_number = request.form.get('serial_number', '').strip()
        lab_id = request.form.get('lab_id')
        machine_type = request.form.get('machine_type')
        next_maintenance_str = request.form.get('next_maintenance')
        
        # Vérification des champs obligatoires
        missing = []
        if not description:
            missing.append('description')
        if not serial_number:
            missing.append('serial_number')
        if not lab_id:
            missing.append('lab_id')
        if not machine_type:
            missing.append('machine_type')
        if not next_maintenance_str:
            missing.append('next_maintenance')
        
        if missing:
            error_msg = f'Champs obligatoires manquants: {", ".join(missing)}'
            print(f"   ❌ {error_msg}")
            return jsonify({'error': error_msg}), 400
        
        # Conversion des types
        try:
            lab_id = int(lab_id)
            next_maintenance = datetime.strptime(next_maintenance_str, '%Y-%m-%d').date()
        except ValueError as e:
            error_msg = f'Format invalide: {str(e)}'
            print(f"   ❌ {error_msg}")
            return jsonify({'error': error_msg}), 400
        
        # Champs optionnels
        status = request.form.get('status', 'planifier')
        technician_name = request.form.get('technician_name', '').strip() or None
        technician_date_str = request.form.get('technician_date', '').strip()
        supervisor_name = request.form.get('supervisor_name', '').strip() or None
        supervisor_date_str = request.form.get('supervisor_date', '').strip()
        
        technician_date = None
        if technician_date_str:
            try:
                technician_date = datetime.strptime(technician_date_str, '%Y-%m-%d').date()
            except ValueError:
                pass
        
        supervisor_date = None
        if supervisor_date_str:
            try:
                supervisor_date = datetime.strptime(supervisor_date_str, '%Y-%m-%d').date()
            except ValueError:
                pass
        
        # Création de la maintenance
        m = PreventiveMaintenance(
            description=description,
            serial_number=serial_number,
            lab_id=lab_id,
            machine_type=machine_type,
            status=status,
            next_maintenance=next_maintenance,
            technician_name=technician_name,
            technician_date=technician_date,
            supervisor_name=supervisor_name,
            supervisor_date=supervisor_date
        )
        db.session.add(m)
        db.session.flush()
        populate_checklist(m.id, machine_type)
        
        # Gestion du PDF si présent
        if 'pdf' in request.files and request.files['pdf'].filename:
            file = request.files['pdf']
            filename = secure_filename(file.filename)
            file.save(os.path.join(app.config['UPLOAD_FOLDER'], filename))
            m.pdf_filename = filename
        
        db.session.commit()
        log_history(m.id, 'créée', f"S/N {serial_number} - {machine_type}")
        print(f"   ✅ Maintenance créée: ID={m.id}, S/N={serial_number}")
        return jsonify({'id': m.id}), 201
    except Exception as e:
        db.session.rollback()
        print(f"❌ Erreur lors de la création: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': f'Erreur serveur: {str(e)}'}), 500

@app.route('/maintenances', methods=['GET'])
def list_maintenances():
    lab_id = request.args.get('lab_id', type=int)
    query = PreventiveMaintenance.query.options(joinedload(PreventiveMaintenance.lab))
    if lab_id:
        query = query.filter(PreventiveMaintenance.lab_id == lab_id)
    ms = query.all()
    return jsonify([{
        'id': m.id,
        'description': m.description,
        'serial_number': m.serial_number,
        'lab': f"{m.lab.name} ({m.lab.code})",
        'lab_id': m.lab_id,
        'machine_type': m.machine_type,
        'status': m.status,
        'next_maintenance': str(m.next_maintenance),
        'last_update': m.last_update.isoformat(),
        'pdf_filename': m.pdf_filename,
        'technician_name': m.technician_name,
        'technician_date': str(m.technician_date) if m.technician_date else None,
        'supervisor_name': m.supervisor_name,
        'supervisor_date': str(m.supervisor_date) if m.supervisor_date else None,
    } for m in ms])

@app.route('/maintenances/<int:m_id>', methods=['GET', 'PUT', 'DELETE'])
def maintenance_detail(m_id):
    m = PreventiveMaintenance.query.get_or_404(m_id)
    if request.method == 'GET':
        return jsonify({
            'id': m.id,
            'description': m.description,
            'serial_number': m.serial_number,
            'lab_id': m.lab_id,
            'lab_name': m.lab.name,
            'lab_code': m.lab.code,
            'machine_type': m.machine_type,
            'status': m.status,
            'next_maintenance': str(m.next_maintenance),
            'last_update': m.last_update.isoformat(),
            'pdf_filename': m.pdf_filename,
            'technician_name': m.technician_name,
            'technician_date': str(m.technician_date) if m.technician_date else None,
            'supervisor_name': m.supervisor_name,
            'supervisor_date': str(m.supervisor_date) if m.supervisor_date else None,
        })
    elif request.method == 'DELETE':
        db.session.delete(m)
        db.session.commit()
        log_history(m_id, 'supprimée')
        return jsonify({'message': 'Supprimée'})
    elif request.method == 'PUT':
        changes = []
        form = request.form
        files = request.files
        
        if 'description' in form and form['description'].strip() != m.description:
            changes.append("Description modifiée")
            m.description = form['description'].strip()
        if 'serial_number' in form and form['serial_number'].strip() != m.serial_number:
            changes.append(f"S/N changé")
            m.serial_number = form['serial_number'].strip()
        if 'lab_id' in form and int(form['lab_id']) != m.lab_id:
            changes.append("Labo changé")
            m.lab_id = int(form['lab_id'])
        if 'machine_type' in form and form['machine_type'] != m.machine_type:
            changes.append(f"Type changé")
            m.machine_type = form['machine_type']
        if 'status' in form and form['status'] != m.status:
            changes.append(f"Statut: {m.status} → {form['status']}")
            m.status = form['status']
        if 'next_maintenance' in form:
            new_date = datetime.strptime(form['next_maintenance'], '%Y-%m-%d').date()
            if new_date != m.next_maintenance:
                changes.append(f"Date changée")
                m.next_maintenance = new_date
        if 'technician_name' in form:
            m.technician_name = form['technician_name'].strip() or None
        if 'technician_date' in form and form['technician_date']:
            m.technician_date = datetime.strptime(form['technician_date'], '%Y-%m-%d').date()
        if 'supervisor_name' in form:
            m.supervisor_name = form['supervisor_name'].strip() or None
        if 'supervisor_date' in form and form['supervisor_date']:
            m.supervisor_date = datetime.strptime(form['supervisor_date'], '%Y-%m-%d').date()
        if 'pdf' in files and files['pdf'].filename:
            filename = secure_filename(files['pdf'].filename)
            files['pdf'].save(os.path.join(app.config['UPLOAD_FOLDER'], filename))
            m.pdf_filename = filename
            changes.append("PDF remplacé")
        
        if changes:
            m.last_update = datetime.utcnow()
            db.session.commit()
            log_history(m.id, 'modifiée', "; ".join(changes))
        
        return jsonify({'message': 'Mis à jour' if changes else 'Aucune modification'})

@app.route('/maintenances/<int:m_id>/pdf', methods=['GET'])
def get_maintenance_pdf(m_id):
    m = PreventiveMaintenance.query.get_or_404(m_id)
    if not m.pdf_filename:
        return jsonify({'error': 'Aucun PDF associé'}), 404
    return send_from_directory(app.config['UPLOAD_FOLDER'], m.pdf_filename)

@app.route('/maintenances/<int:m_id>/checklist', methods=['GET', 'PUT'])
def checklist(m_id):
    PreventiveMaintenance.query.get_or_404(m_id)
    if request.method == 'GET':
        items = ChecklistItem.query.filter_by(maintenance_id=m_id).order_by(ChecklistItem.no).all()
        return jsonify([{
            'id': i.id,
            'no': i.no,
            'description': i.description,
            'item_type': i.item_type,
            'checked': i.checked,
            'notes': i.notes or ''
        } for i in items])
    
    # PUT
    data = request.get_json()
    for item in data:
        ci = ChecklistItem.query.get(item['id'])
        if ci and ci.maintenance_id == m_id:
            ci.checked = item.get('checked', ci.checked)
            ci.notes = item.get('notes')
    db.session.commit()
    log_history(m_id, 'checklist_updated')
    return jsonify({'message': 'Checklist mise à jour'})

@app.route('/maintenances/<int:m_id>/history', methods=['GET'])
def get_history(m_id):
    PreventiveMaintenance.query.get_or_404(m_id)
    histories = History.query.filter_by(maintenance_id=m_id).order_by(History.timestamp.desc()).all()
    return jsonify([{
        'action': h.action,
        'details': h.details or '',
        'date': h.timestamp.isoformat()
    } for h in histories])

@app.route('/labs/<int:lab_id>/history', methods=['GET'])
def get_lab_history(lab_id):
    lab = Lab.query.get_or_404(lab_id)
    maintenances = PreventiveMaintenance.query.filter_by(lab_id=lab_id).options(joinedload(PreventiveMaintenance.histories)).all()
    history_entries = []
    for m in maintenances:
        for h in m.histories:
            history_entries.append({
                'maintenance_id': m.id,
                'serial_number': m.serial_number,
                'machine_type': m.machine_type,
                'action': h.action,
                'details': h.details or '',
                'timestamp': h.timestamp.isoformat(),
                'next_maintenance': str(m.next_maintenance),
                'status': m.status
            })
    history_entries.sort(key=lambda x: x['timestamp'], reverse=True)
    return jsonify({
        'lab_name': lab.name,
        'lab_code': lab.code,
        'history': history_entries
    })

@app.route('/labs/<int:lab_id>/history/pdf', methods=['GET'])
def download_lab_history_pdf(lab_id):
    lab = Lab.query.get_or_404(lab_id)
    maintenances = PreventiveMaintenance.query.filter_by(lab_id=lab_id).options(joinedload(PreventiveMaintenance.histories)).all()
    
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4)
    styles = getSampleStyleSheet()
    elements = []
    
    elements.append(Paragraph(f"Historique des Maintenances Préventives<br/>{lab.name} ({lab.code})", styles['Title']))
    elements.append(Spacer(1, 20))
    elements.append(Paragraph(f"Généré le : {datetime.now().strftime('%d/%m/%Y à %H:%M')}", styles['Normal']))
    elements.append(Spacer(1, 30))
    
    data = [['Date', 'S/N Machine', 'Type', 'Action', 'Détails', 'Prochaine Maint.', 'Statut']]
    for m in maintenances:
        for h in sorted(m.histories, key=lambda x: x.timestamp, reverse=True):
            data.append([
                h.timestamp.strftime('%d/%m/%Y %H:%M'),
                m.serial_number,
                m.machine_type,
                h.action,
                h.details or '-',
                m.next_maintenance.strftime('%d/%m/%Y'),
                m.status
            ])
    
    table = Table(data, colWidths=[75, 80, 50, 70, 130, 75, 60])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.black),
        ('FONTSIZE', (0, 1), (-1, -1), 8),  # ← Corrigé : 8 au lieu de l'emoji
    ]))
    
    elements.append(table)
    doc.build(elements)
    buffer.seek(0)
    
    response = make_response(buffer.getvalue())
    response.headers['Content-Type'] = 'application/pdf'
    response.headers['Content-Disposition'] = f'attachment; filename=historique_{lab.code}_{datetime.now().strftime("%Y%m%d")}.pdf'
    return response

if __name__ == '__main__':
    print("\n" + "="*60)
    print("🚀 Serveur Flask YHLO Maintenance démarré avec succès !")
    print("="*60)
    print("📍 URL: http://localhost:5000")
    print("🔗 Health check: http://localhost:5000/health")
    print("📋 Labs: http://localhost:5000/labs")
    print("="*60 + "\n")
    app.run(debug=True, host='0.0.0.0', port=5000)
