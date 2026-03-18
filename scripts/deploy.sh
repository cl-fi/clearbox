#!/bin/bash
# scripts/deploy.sh — Deploy the clearbox Move package to Sui Testnet
set -e

cd "$(dirname "$0")/../contracts"

echo "Building clearbox Move package..."
sui move build

echo "Publishing to Sui Testnet..."
RESULT=$(sui client publish --gas-budget 100000000 --json)

PACKAGE_ID=$(echo "$RESULT" | jq -r '.objectChanges[] | select(.type == "published") | .packageId')

echo ""
echo "========================================="
echo "Package deployed!"
echo "PACKAGE_ID=$PACKAGE_ID"
echo "========================================="
echo ""
echo "Add this to your .env file:"
echo "PACKAGE_ID=$PACKAGE_ID"
