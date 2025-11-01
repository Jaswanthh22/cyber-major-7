from flask import Flask, request, jsonify, render_template, session, redirect, url_for
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
try:
    import importlib
    dotenv = importlib.import_module('dotenv')  # type: ignore
    load_dotenv = dotenv.load_dotenv
except Exception:
    # If python-dotenv is not available, provide a no-op fallback and warn the user.
    def load_dotenv():
        print("⚠️ python-dotenv is not installed. Skipping .env loading. Install with: pip install python-dotenv")
        return False
import secrets
import datetime
import requests
import os
import smtplib
from email.mime.text import MIMEText

# Load environment variables
load_dotenv()

app = Flask(__name__)
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY')
app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY')
jwt = JWTManager(app)

# Gmail config
GMAIL_USER = os.getenv('GMAIL_USER')
GMAIL_PASS = os.getenv('GMAIL_PASS')

# Temporary OTP store
temp_mfa = {}

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/login', methods=['POST'])
def login():
    github_username = request.form.get('github_username')
    github_repo = request.form.get('github_repo')
    user_email = request.form.get('user_email')

    if not all([github_username, github_repo, user_email]):
        return render_template('index.html', error="All fields are required!")

    session['github_username'] = github_username
    session['github_repo'] = github_repo
    session['user_email'] = user_email

    # Generate OTP
    otp = f"{secrets.randbelow(1000000):06d}"
    temp_mfa[github_username] = {
        'otp': otp,
        'exp': datetime.datetime.now() + datetime.timedelta(minutes=5)
    }

    # Send Email via Gmail App Password
    msg = MIMEText(f"Your MFA OTP for Secure Git/DevOps Access: {otp}\n\nValid for 5 minutes.")
    msg['Subject'] = 'MFA OTP - Secure Git Access'
    msg['From'] = GMAIL_USER
    msg['To'] = user_email

    try:
        server = smtplib.SMTP('smtp.gmail.com', 587)
        server.starttls()
        server.login(GMAIL_USER, GMAIL_PASS)
        server.sendmail(GMAIL_USER, user_email, msg.as_string())
        server.quit()
        print(f"✅ OTP sent to {user_email}")
    except Exception as e:
        print(f"❌ Email sending failed: {e}")
        return render_template('index.html', error="Failed to send OTP. Check your Gmail credentials.")

    return render_template('mfa.html', email=user_email)

@app.route('/verify', methods=['POST'])
def verify():
    github_username = session.get('github_username')
    otp_entered = request.form.get('otp').strip()

    stored = temp_mfa.get(github_username)
    if not stored or datetime.datetime.now() > stored['exp'] or stored['otp'] != otp_entered:
        return render_template('mfa.html', email=session.get('user_email'), error="Invalid or expired OTP.")

    # Create JWT token
    role = 'admin'
    token = create_access_token(identity={
        'username': github_username,
        'role': role,
        'repo': session.get('github_repo')
    })

    del temp_mfa[github_username]
    session['access_token'] = token

    # Redirect to the user's GitHub repository once MFA succeeds
    github_repo = session.get('github_repo')
    if github_repo:
        repo_url = f"https://github.com/{github_username}/{github_repo}"
        return redirect(repo_url)

    return redirect(url_for('dashboard'))

@app.route('/dashboard')
@jwt_required()
def dashboard():
    current_user = get_jwt_identity()
    github_repo = session.get('github_repo')

    # Fetch GitHub files
    try:
        url = f"https://api.github.com/repos/{current_user['username']}/{github_repo}/contents"
        response = requests.get(url)
        files = [item['name'] for item in response.json() if item['type'] == 'file']
    except Exception as e:
        print(f"⚠️ GitHub Error: {e}")
        files = ["README.md", "app.py"]

    return render_template('dashboard.html', user=current_user, files=files)

if __name__ == '__main__':
    print("🚀 Starting Secure Git/DevOps Access App...")
    print("Visit http://localhost:5000")
    app.run(debug=True)
