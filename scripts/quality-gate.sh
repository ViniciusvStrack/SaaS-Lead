#!/usr/bin/env bash
set -euo pipefail

echo "🔍 Running quality gate across all projects..."
echo ""

# Typecheck
echo "📋 Running typecheck..."
pnpm typecheck
echo "✅ Typecheck passed"
echo ""

# Lint
echo "📋 Running lint..."
pnpm lint
echo "✅ Lint passed"
echo ""

# Tests
echo "📋 Running tests..."
pnpm test
echo "✅ Tests passed"
echo ""

echo "🎉 All quality gates passed!"
