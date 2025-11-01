# server.py
from flask import Flask, jsonify, request
from flask_cors import CORS
import requests
import os

app = Flask(__name__)
CORS(app)

HEYGEN_API_KEY = "=="
HEYGEN_BASE = "https://api.heygen.com"
OPENAI_API_KEY = "=="

@app.route("/start", methods=["POST"])
def start_session():
    """Start both HeyGen and return config for OpenAI"""
    try:
        data = request.json or {}
        user_name = data.get("name", "User")
        
        # Create HeyGen streaming session
        url = f"{HEYGEN_BASE}/v1/streaming.new"
        headers = {
            "Content-Type": "application/json",
            "X-Api-Key": HEYGEN_API_KEY
        }
        
        payload = {
            "quality": "high",
            "avatar_name": "default"
        }
        
        resp = requests.post(url, headers=headers, json=payload)
        if resp.status_code != 200:
            return jsonify({"error": "Failed to create HeyGen session", "detail": resp.text}), 500
        
        session_data = resp.json()
        
        # Return both HeyGen session and OpenAI key
        return jsonify({
            "heygen": session_data.get("data", {}),
            "openai_key": OPENAI_API_KEY,
            "user_name": user_name
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/talk", methods=["POST"])
def send_talk():
    """Send text to HeyGen avatar"""
    try:
        data = request.json
        session_id = data.get("session_id")
        text = data.get("text", "")
        
        if not session_id or not text:
            return jsonify({"error": "session_id and text required"}), 400
        
        url = f"{HEYGEN_BASE}/v1/streaming.task"
        headers = {
            "Content-Type": "application/json",
            "X-Api-Key": HEYGEN_API_KEY
        }
        
        payload = {
            "session_id": session_id,
            "text": text,
            "task_type": "repeat"
        }
        
        resp = requests.post(url, headers=headers, json=payload)
        return jsonify(resp.json()), resp.status_code
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/stop", methods=["POST"])
def stop_session():
    """Stop HeyGen session"""
    try:
        data = request.json
        session_id = data.get("session_id")
        
        if not session_id:
            return jsonify({"error": "session_id required"}), 400
        
        url = f"{HEYGEN_BASE}/v1/streaming.stop"
        headers = {
            "Content-Type": "application/json",
            "X-Api-Key": HEYGEN_API_KEY
        }
        
        resp = requests.post(url, headers=headers, json={"session_id": session_id})
        return jsonify(resp.json()), resp.status_code
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    print("\n" + "="*50)
    print("🎭 HeyGen + OpenAI Live Avatar Server")
    print("="*50)
    if not OPENAI_API_KEY:
        print("⚠️  WARNING: OPENAI_API_KEY not set!")
        print("   Set with: export OPENAI_API_KEY=your_key")
    else:
        print("✅ OpenAI API Key configured")
    print("🚀 Server running on http://localhost:5000")
    print("="*50 + "\n")
    app.run(host="0.0.0.0", port=5000, debug=True)