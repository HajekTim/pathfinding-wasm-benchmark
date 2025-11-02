#!/bin/bash
# Setup script for Pathfinding Visualizer

set -e

echo "🚀 Setting up Pathfinding Visualizer..."

# Check for Rust
if ! command -v rustc &> /dev/null; then
    echo "❌ Rust is not installed. Please install from https://rustup.rs/"
    exit 1
fi

# Check for Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install from https://nodejs.org/"
    exit 1
fi

# Check for wasm-pack
if ! command -v wasm-pack &> /dev/null; then
    echo "📦 Installing wasm-pack..."
    cargo install wasm-pack
fi

# Add WASM target
echo "🎯 Adding WASM target..."
rustup target add wasm32-unknown-unknown

# Install Node dependencies
echo "📚 Installing Node.js dependencies..."
npm install

# Build WASM module
echo "🔨 Building Rust/WASM module..."
npm run build:wasm

echo "✅ Setup complete!"
echo ""
echo "To start the development server, run:"
echo "  npm run dev"
echo ""
echo "To build for production, run:"
echo "  npm run build:all"

