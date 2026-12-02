#!/bin/bash

# Test License Validation Script
# This script tests the license validation API

API_URL="https://us-central1-fournotfouraaps.cloudfunctions.net/api"
# Usage: ./test-license.sh <license-key>   (or set LICENSE_KEY)
LICENSE_KEY="${1:-${LICENSE_KEY:-404APP-00000000-000000}}"

echo "========================================="
echo "Testing API Sniffer License Validation"
echo "========================================="
echo ""

# Test 1: Health Check
echo "Test 1: Health Check"
echo "---------------------"
curl -s "${API_URL}/health" | jq .
echo ""
echo ""

# Test 2: Validate License
echo "Test 2: Validate License"
echo "------------------------"
echo "License Key: ${LICENSE_KEY}"
curl -s -X POST "${API_URL}/license/validate" \
  -H "Content-Type: application/json" \
  -d "{\"key\":\"${LICENSE_KEY}\",\"extensionVersion\":\"1.0.0\"}" | jq .
echo ""
echo ""

# Test 3: Validate Invalid License
echo "Test 3: Validate Invalid License"
echo "---------------------------------"
curl -s -X POST "${API_URL}/license/validate" \
  -H "Content-Type: application/json" \
  -d "{\"key\":\"INVALID-KEY-0000-0000\",\"extensionVersion\":\"1.0.0\"}" | jq .
echo ""
echo ""

# Test 4: Create License (Optional - requires valid data)
echo "Test 4: Create License (Optional)"
echo "----------------------------------"
echo "Skipping - requires valid user data"
echo ""

echo "========================================="
echo "Tests Complete"
echo "========================================="
