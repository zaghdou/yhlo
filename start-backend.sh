#!/bin/bash

echo "Starting Backend Server..."
echo ""
echo "Make sure you have:"
echo "1. Python installed"
echo "2. Backend folder with app.py"
echo "3. Dependencies installed (pip install -r requirements.txt)"
echo "4. MySQL running"
echo "5. .env file configured"
echo ""
echo "Starting server on http://localhost:5000"
echo "Press Ctrl+C to stop the server"
echo ""

cd backend
python app.py 