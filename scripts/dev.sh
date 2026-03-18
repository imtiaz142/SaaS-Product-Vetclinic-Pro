#!/bin/bash

# VetClinic Pro - Development Runner
# Starts Python backend, Next.js renderer, and Electron shell

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

echo "🏥 Starting VetClinic Pro Development Environment..."

# Check if Python venv exists, create if not
if [ ! -d "$PROJECT_DIR/python/.venv" ]; then
  echo "📦 Creating Python virtual environment..."
  cd "$PROJECT_DIR/python"
  python3 -m venv .venv
  source .venv/bin/activate
  pip install -r requirements.txt
  cd "$PROJECT_DIR"
else
  source "$PROJECT_DIR/python/.venv/bin/activate"
fi

# Check if node_modules exists for renderer
if [ ! -d "$PROJECT_DIR/renderer/node_modules" ]; then
  echo "📦 Installing renderer dependencies..."
  cd "$PROJECT_DIR/renderer"
  npm install
  cd "$PROJECT_DIR"
fi

# Function to cleanup on exit
cleanup() {
  echo ""
  echo "🛑 Shutting down VetClinic Pro..."
  kill $PYTHON_PID $NEXT_PID 2>/dev/null || true
  wait $PYTHON_PID $NEXT_PID 2>/dev/null || true
  echo "👋 Goodbye!"
}
trap cleanup EXIT INT TERM

# Start Python FastAPI backend
echo "🐍 Starting Python FastAPI backend on port 8787..."
cd "$PROJECT_DIR/python"
source .venv/bin/activate
uvicorn main:app --reload --port 8787 &
PYTHON_PID=$!

# Start Next.js renderer
echo "⚛️  Starting Next.js renderer on port 3000..."
cd "$PROJECT_DIR/renderer"
npm run dev &
NEXT_PID=$!

echo ""
echo "✅ VetClinic Pro is starting up!"
echo "   Backend API: http://localhost:8787"
echo "   Frontend:    http://localhost:3000"
echo "   API Docs:    http://localhost:8787/docs"
echo ""
echo "Press Ctrl+C to stop all services."

# Wait for all background processes
wait
