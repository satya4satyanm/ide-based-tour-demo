#!/bin/bash

# Simple script to run the demo
# Checks for available HTTP servers and starts one

echo "🎯 Starting Tour Runtime Demo..."
echo ""

# Check for Python 3
if command -v python3 &> /dev/null; then
    echo "Using Python 3 HTTP server..."
    echo "Open http://localhost:8000/demo/index.html in your browser"
    echo ""
    python3 -m http.server 8000
# Check for Python 2
elif command -v python &> /dev/null; then
    echo "Using Python 2 HTTP server..."
    echo "Open http://localhost:8000/demo/index.html in your browser"
    echo ""
    python -m SimpleHTTPServer 8000
# Check for PHP
elif command -v php &> /dev/null; then
    echo "Using PHP built-in server..."
    echo "Open http://localhost:8000/demo/index.html in your browser"
    echo ""
    php -S localhost:8000
else
    echo "❌ No HTTP server found!"
    echo ""
    echo "Please install one of the following:"
    echo "  - Python 3: python3 -m http.server 8000"
    echo "  - Node.js http-server: npx http-server -p 8000"
    echo "  - PHP: php -S localhost:8000"
    echo ""
    echo "Then open http://localhost:8000/demo/index.html in your browser"
    exit 1
fi

